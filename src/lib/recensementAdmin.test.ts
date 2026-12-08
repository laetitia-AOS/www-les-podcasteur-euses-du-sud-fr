// Recensement « On se compte », administration : chiffres, avertissement sous 5 réponses, exports. Données fictives uniquement.
import { describe, expect, it } from "vitest";
import { QUESTIONS, nettoyerReseau } from "../../supabase/functions/_shared/recensement";
import { nettoyerSvg, verifierLogo, RE_NOM_LOGO } from "../../supabase/functions/_shared/recensement-logo";
import {
  AVERTISSEMENT_SEUIL, aLienDiffusion, choixOrientation, csvEmails, csvReponses, csvVisibles, filtresLisibles, lienDiffusion, lignesCompte, lignesJours,
  lignesQuestion, lireBilan, lireEtat, lireOrientation, nomFichierExport, regionsDuTerritoire, sousSeuil, trierReseaux, valeurOrientation,
  type ReseauAdmin,
} from "./recensementAdmin";

const reseau = (p: Partial<ReseauAdmin>): ReseauAdmin => ({
  id: "1", nom: "Réseau fictif", slug: "fictif", portee: "regionale", regions: ["bretagne"], ville: null, lien: null, contact_nom: null, contact_email: null, contact_telephone: null,
  relation: "admin", role: "signale", statut: "signale", logo: null, charte_acceptee_le: null, created_at: "2026-12-08T10:00:00Z", ...p,
});
const reseaux = [
  reseau({ slug: "pds", nom: "Les Podcasteur·euses du Sud", role: "co_porteur", statut: "partenaire", regions: ["provence-alpes-cote-d-azur", "corse", "monaco"] }),
  reseau({ slug: "podouest", nom: "PodOuest", role: "partenaire", statut: "partenaire", regions: ["nouvelle-aquitaine"] }),
  reseau({ slug: "attente", nom: "Collectif en attente", statut: "en_attente" }),
  reseau({ slug: "refuse", nom: "Collectif refusé", statut: "refuse" }),
  reseau({ slug: "bordeaux-podcast", nom: "Bordeaux Podcast" }),
];

describe("recensement admin : avertissement « Moins de 5 réponses »", () => {
  it("vaut pour 1 à 4 réponses, pas pour 0 ni à partir de 5", () => {
    expect(AVERTISSEMENT_SEUIL).toBe("Moins de 5 réponses : ne pas publier");
    expect([0, 1, 4, 5, 12].map(sousSeuil)).toEqual([false, true, true, false, false]);
  });

  it("s'applique à chaque chiffre détaillé d'une question, avec la part parmi les personnes qui ont répondu", () => {
    const b = lireBilan({ total: 20, questions: { revenu_montant: { "0": 10, moins_1000: 4, pirate: 3 } }, repondants: { revenu_montant: 14 } });
    const { repondants, lignes } = lignesQuestion(QUESTIONS.montant, b);
    expect(repondants).toBe(14);
    expect(lignes.map((l) => l.v)).toEqual(QUESTIONS.montant.choix.map((c) => c.v));
    expect(lignes.find((l) => l.v === "0")).toMatchObject({ n: 10, part: 71, alerte: false });
    expect(lignes.find((l) => l.v === "moins_1000")).toMatchObject({ n: 4, part: 29, alerte: true });
    expect(lignes.find((l) => l.v === "plus_30000")).toMatchObject({ n: 0, part: 0, alerte: false });
  });

  it("ne s'applique jamais au simple nombre de réponses par région, par réseau ou par jour", () => {
    const b = lireBilan({ total: 7, regions: { corse: 1, bretagne: 6 }, jours: { "2026-12-09": 2, "2026-12-08": 5 } });
    expect(lignesCompte(b.regions, (k) => k, b.total)).toEqual([
      { v: "bretagne", l: "bretagne", n: 6, part: 86, alerte: false }, { v: "corse", l: "corse", n: 1, part: 14, alerte: false },
    ]);
    expect(lignesJours(b).map((l) => [l.v, l.n, l.alerte])).toEqual([["2026-12-08", 5, false], ["2026-12-09", 2, false]]);
    expect(lignesJours(b)[0].l).toBe("8 déc. 2026");
  });

  it("ne garde que des nombres dans la réponse du serveur", () => {
    expect(lireBilan(null)).toMatchObject({ total: 0, regions: {}, questions: {}, commentaires: 0 });
    expect(lireBilan({ total: "12", regions: { corse: "<b>", bretagne: -2, guyane: 3.9 } })).toMatchObject({ total: 0, regions: { guyane: 3 } });
  });
});

describe("recensement admin : réseaux et fiches", () => {
  it("classe : en attente, co-porteurs, partenaires, signalés, refusés", () => {
    expect(trierReseaux(reseaux).map((r) => r.slug)).toEqual(["attente", "pds", "podouest", "bordeaux-podcast", "refuse"]);
  });

  it("donne un lien de diffusion aux seuls co-porteurs et partenaires", () => {
    expect(reseaux.filter(aLienDiffusion).map((r) => r.slug)).toEqual(["pds", "podouest"]);
    expect(lienDiffusion("podouest")).toBe("https://www.les-podcasteur-euses-du-sud.fr/recensement?reseau=podouest");
  });

  it("propose comme orientation les co-porteurs, les autres partenaires, ou aucun réseau", () => {
    expect(choixOrientation(reseaux).map((c) => c.v)).toEqual(["pds", "outremer", "reseau:podouest", "aucun"]);
    // Un réseau national, même partenaire, n'oriente jamais une fiche « Être visible ».
    const national = reseau({ slug: "national", nom: "Réseau national fictif", role: "partenaire", statut: "partenaire", portee: "nationale", regions: [] });
    expect(choixOrientation([...reseaux, national]).map((c) => c.v)).toEqual(["pds", "outremer", "reseau:podouest", "aucun"]);
    expect(valeurOrientation({ orientation: "reseau", reseau_oriente: "podouest" })).toBe("reseau:podouest");
    expect(valeurOrientation({ orientation: "pds", reseau_oriente: "" })).toBe("pds");
    expect(lireOrientation("reseau:podouest")).toEqual({ orientation: "reseau", reseau: "podouest" });
    expect(lireOrientation("n'importe quoi")).toEqual({ orientation: "aucun", reseau: "" });
  });

  it("formulaire public : le lien est obligatoire, la ville reste facultative", () => {
    const base = { nom: "Réseau fictif", regions: ["bretagne"], relation: "connait" };
    expect(nettoyerReseau(base)).toMatchObject({ ok: false, erreur: expect.stringContaining("lien") });
    expect(nettoyerReseau({ ...base, lien: "https://exemple.test" })).toMatchObject({ ok: true, donnees: { ville: null } });
  });
});

describe("recensement admin : exports", () => {
  it("territoire : une région, ou toutes celles d'un réseau", () => {
    expect(regionsDuTerritoire("bretagne", reseaux)).toEqual(["bretagne"]);
    expect(regionsDuTerritoire("reseau:pds", reseaux)).toEqual(["provence-alpes-cote-d-azur", "corse", "monaco"]);
    expect(regionsDuTerritoire("atlantide", reseaux)).toEqual([]);
    expect(regionsDuTerritoire("", reseaux)).toEqual([]);
  });

  it("réponses : choix en toutes lettres, sans identifiant, formules neutralisées", () => {
    const csv = csvReponses([{ created_at: "2026-12-08", region: "nouvelle-aquitaine", departement: "64", reseau_relais: "podouest", roles: ["auteur", "technicien"],
      revenu_montant: "moins_1000", besoins: [], reseau_nom: "=HYPERLINK(\"x\")", commentaire: "Essai \"fictif\"" }], reseaux);
    const [entete, ligne] = csv.split("\n");
    expect(entete).toContain('"Date","Région","Département","Réseau relais","Q1 – Quel(s) rôle(s) as-tu ?"');
    expect(entete).not.toMatch(/"id"|e-mail/i);
    expect(ligne).toContain('"08/12/2026","Nouvelle-Aquitaine","64","PodOuest","Auteur/autrice (écriture) | Technicien·ne (montage, mixage)"');
    expect(ligne).toContain('"Moins de 1 000 €"');
    expect(ligne).toContain(`"'=HYPERLINK(""x"")"`);
    expect(ligne).toContain('"Essai ""fictif"""');
  });

  it("fiches et e-mails : colonnes prévues seulement", () => {
    expect(csvVisibles([{ nom: "Camille Essai", nom_podcast: "Podcast fictif", lien_ecoute: "https://exemple.test", region: "corse", email: "camille@exemple.test", telephone: null, statut: "publie", created_at: "2026-12-08T09:00:00Z" }]).split("\n"))
      .toEqual(['"Nom","Podcast","Lien d\'écoute","Région","E-mail","Téléphone","Statut","Date"', '"Camille Essai","Podcast fictif","https://exemple.test","Corse","camille@exemple.test","","Publiée","08/12/2026"']);
    expect(csvEmails([{ email: "camille@exemple.test", created_at: "2026-12-08T09:00:00Z" }])).toBe('"E-mail","Date"\n"camille@exemple.test","08/12/2026"');
    expect(nomFichierExport("visibles", "2026-12-08")).toBe("recensement_fiches-visibles_2026-12-08.csv");
  });

  it("journal : filtres lisibles", () => {
    expect(filtresLisibles({}, reseaux)).toBe("Tout");
    expect(filtresLisibles({ regions: ["corse", "bretagne"], reseau: "podouest" }, reseaux)).toBe("Corse, Bretagne · relais : PodOuest");
    expect(filtresLisibles({ reseau: "direct" }, reseaux)).toBe("relais : Lien direct (sans réseau)");
  });
});

describe("recensement admin : réglages et logos", () => {
  it("questionnaire ouvert par défaut, message de fermeture jamais vide", () => {
    expect(lireEtat(null)).toMatchObject({ ouvert: true });
    expect(lireEtat({ ouvert: false, message: " " }).message).toMatch(/fermé/);
    expect(lireEtat({ ouvert: false, message: "Clos le 31 mars." })).toEqual({ ouvert: false, message: "Clos le 31 mars.", seuil: 50 });
    expect(lireEtat({ ouvert: true, message: "x", seuil: 80 }).seuil).toBe(80);
  });

  it("nettoie un SVG : scripts, actions, commentaires et liens externes retirés", () => {
    const sale = `<?xml version="1.0"?><!-- note --><svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(2)</script><a href="https://exemple.test"><use href="#forme"/></a><foreignObject><b>x</b></foreignObject><path id="forme" d="M0 0h10v10z" onclick='x()'/></svg>`;
    const propre = nettoyerSvg(sale);
    expect(propre).not.toMatch(/script|onload|onclick|foreignObject|exemple\.test|note/);
    expect(propre).toContain('<use href="#forme"/>');
    expect(propre).toContain('d="M0 0h10v10z"');
    const r = verifierLogo(new TextEncoder().encode(sale));
    expect(r).toMatchObject({ ok: true, ext: "svg", mime: "image/svg+xml" });
    expect(r.ok && new TextDecoder().decode(r.octets)).toBe(propre);
  });

  it("refuse ce qui reste dangereux après nettoyage, les faux fichiers et les fichiers trop lourds", () => {
    const enc = (s: string) => new TextEncoder().encode(s);
    expect(verifierLogo(enc(`<svg xmlns="http://www.w3.org/2000/svg"><style>@import url(https://exemple.test/a.css)</style></svg>`)).ok).toBe(false);
    expect(verifierLogo(enc(`<svg xmlns="http://www.w3.org/2000/svg"><rect fill="url(https://exemple.test/x)"/></svg>`)).ok).toBe(false);
    expect(verifierLogo(enc("<html><body>pas une image</body></html>")).ok).toBe(false);
    expect(verifierLogo(new Uint8Array(0)).ok).toBe(false);
    expect(verifierLogo(new Uint8Array(2 * 1024 * 1024 + 1)).ok).toBe(false);
    expect(verifierLogo(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])).ok && "png").toBe("png");
    expect(verifierLogo(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0])).ok).toBe(true);
    expect(verifierLogo(new Uint8Array([0x47, 0x49, 0x46, 0x38])).ok).toBe(false);
  });

  it("ne sert que les noms de logos produits par le dépôt", () => {
    expect(RE_NOM_LOGO.test("0f8fad5b-d9cb-469f-a165-70867728950e-1796760000000.svg")).toBe(true);
    expect(RE_NOM_LOGO.test("../secret.png")).toBe(false);
    expect(RE_NOM_LOGO.test("0f8fad5b-d9cb-469f-a165-70867728950e-1796760000000.html")).toBe(false);
  });
});
