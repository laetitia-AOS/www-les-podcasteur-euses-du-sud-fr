import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { REGIONS, nettoyerReseau } from "../../supabase/functions/_shared/recensement";
import {
  FAQ_RECENSEMENT, SEO_RECENSEMENT, PHRASE_APPEL, compteurVisible, corpsRobots, couvertureReseau, libelleRegions, lireSeuil, lignesTableau, lireCompteurs, maxCarte, niveauCarte, pageRobots,
  regionsRepresentees, texteRegions, texteReponses, groupesPodcasts,
} from "./recensementVitrine";
import { CARTE_REGIONS } from "../components/recensement/carteFrance";

const reseau = { nom: "Réseau fictif", regions: ["bretagne"], ville: "Rennes", lien: "https://exemple.test", relation: "connait" };
const anime = { ...reseau, relation: "anime", contact_nom: "Camille Essai", contact_email: "Camille@Exemple.test", contact_telephone: "06 00 00 00 00" };

describe("podcasts recensés : recherche par nom", () => {
  const podcasts = [
    { nom_podcast: "Échos fictifs", lien_ecoute: "https://exemple.test/echos", region: "bretagne" },
    { nom_podcast: "Voix de test", lien_ecoute: "https://exemple.test/voix", region: "corse" },
  ];
  it("trouve un nom sans tenir compte des accents, de la casse et des espaces autour", () => {
    expect(groupesPodcasts(podcasts, " ECHOS ").map((g) => g.liste)).toEqual([[podcasts[0]]]);
  });
  it("ne cherche ni dans les liens ni dans les régions et retrouve tout à l'effacement", () => {
    expect(groupesPodcasts(podcasts, "bretagne")).toEqual([]);
    expect(groupesPodcasts(podcasts, "exemple.test")).toEqual([]);
    expect(groupesPodcasts(podcasts).flatMap((g) => g.liste)).toHaveLength(2);
  });
});

describe("recensement : formulaire « Ajoute ton réseau »", () => {
  it("demande un nom, au moins une région connue et le lien avec le réseau", () => {
    expect(nettoyerReseau(reseau).ok).toBe(true);
    expect(nettoyerReseau({ ...reseau, nom: "  " }).ok).toBe(false);
    expect(nettoyerReseau({ ...reseau, regions: [] }).ok).toBe(false);
    expect(nettoyerReseau({ ...reseau, regions: ["atlantide"] }).ok).toBe(false);
    expect(nettoyerReseau({ ...reseau, regions: "bretagne" }).ok).toBe(false);
    expect(nettoyerReseau({ ...reseau, relation: "admin" }).ok).toBe(false);
    expect(nettoyerReseau({ ...reseau, relation: undefined }).ok).toBe(false);
  });

  it("lien obligatoire, ville facultative, lien en http ou https seulement, textes nettoyés", () => {
    expect(nettoyerReseau({ nom: "Réseau", regions: ["corse"], relation: "connait" }).ok).toBe(false);
    expect(nettoyerReseau({ nom: "Réseau", regions: ["corse"], relation: "connait", lien: "  " }).ok).toBe(false);
    expect(nettoyerReseau({ nom: "Réseau", regions: ["corse"], relation: "connait", lien: "https://exemple.test/reseau" })).toMatchObject({ ok: true, donnees: { ville: null, lien: "https://exemple.test/reseau" } });
    expect(nettoyerReseau({ ...reseau, lien: "javascript:alert(1)" }).ok).toBe(false);
    expect(nettoyerReseau({ ...reseau, lien: "instagram.com/reseau" }).ok).toBe(false);
    expect(nettoyerReseau({ ...reseau, nom: "<b>Réseau</b>  fictif", regions: ["bretagne", "bretagne"] })).toMatchObject({ ok: true, donnees: { nom: "b Réseau /b fictif", regions: ["bretagne"] } });
  });

  it("le contact n'est demandé, et gardé, que pour « Je l'anime »", () => {
    expect(nettoyerReseau(anime)).toMatchObject({ ok: true, donnees: { contact_nom: "Camille Essai", contact_email: "camille@exemple.test", contact_telephone: "06 00 00 00 00" } });
    expect(nettoyerReseau({ ...anime, contact_email: "pas-une-adresse" }).ok).toBe(false);
    expect(nettoyerReseau({ ...anime, contact_nom: "" }).ok).toBe(false);
    expect(nettoyerReseau({ ...anime, contact_telephone: "<script>" }).ok).toBe(false);
    expect(nettoyerReseau({ ...anime, contact_telephone: "" }).ok).toBe(true);
    expect(nettoyerReseau({ ...anime, relation: "connait" })).toMatchObject({ ok: true, donnees: { contact_nom: null, contact_email: null, contact_telephone: null } });
  });
});

describe("recensement : compteur et carte", () => {
  const c = lireCompteurs({ total: 312, regions: { bretagne: 1, "ile-de-france": 40, guadeloupe: 3, monaco: 2, atlantide: 9, corse: "7", normandie: -1 } });

  it("ne garde que des nombres pour les régions connues", () => {
    expect(c).toEqual({ total: 312, regions: { bretagne: 1, "ile-de-france": 40, guadeloupe: 3, monaco: 2 } });
    expect(lireCompteurs(null)).toEqual({ total: 0, regions: {} });
    expect(lireCompteurs("x")).toEqual({ total: 0, regions: {} });
  });

  it("compte les régions représentées, sans Monaco ni l'étranger", () => {
    expect(regionsRepresentees(c)).toBe(3);
    expect(texteReponses(312)).toBe("312 réponses");
    expect(texteReponses(1)).toBe("1 réponse");
    expect(texteReponses(0)).toBe("0 réponse");
    expect(texteReponses(1200)).toBe("1 200 réponses");
    expect(texteRegions(1)).toBe("1 région représentée");
    expect(texteRegions(3)).toBe("3 régions représentées");
  });

  it("colore une zone dès la première réponse et donne le chiffre exact dans le tableau", () => {
    expect(maxCarte(c)).toBe(40);
    expect(niveauCarte(0, 40)).toBe(0);
    expect(niveauCarte(1, 40)).toBe(1);
    expect(niveauCarte(40, 40)).toBe(4);
    expect(niveauCarte(1, 1)).toBe(4);
    expect(niveauCarte(5, 0)).toBe(0);
    const lignes = lignesTableau(c).flatMap((g) => g.lignes);
    expect(lignes).toHaveLength(26);
    expect(lignes.find((l) => l.v === "bretagne")?.n).toBe(1);
    expect(lignes.find((l) => l.v === "normandie")?.n).toBe(0);
  });

  it("dessine les 13 régions de métropole, et seulement elles", () => {
    expect(Object.keys(CARTE_REGIONS).sort()).toEqual(REGIONS.filter((r) => r.groupe === "metropole").map((r) => r.v).sort());
  });

  it("résume les régions d'un réseau", () => {
    expect(libelleRegions(["bretagne", "pays-de-la-loire"])).toBe("Bretagne, Pays de la Loire");
    expect(libelleRegions(REGIONS.filter((r) => r.groupe === "outremer").map((r) => r.v))).toBe("Outre-mer");
    expect(libelleRegions([])).toBe("");
  });
});

describe("recensement : page lisible sans JavaScript", () => {
  const index = readFileSync("index.html", "utf8");
  const c = lireCompteurs({ total: 312, regions: { bretagne: 12 } });

  it("porte le titre, la description, l'adresse et l'image de la page", () => {
    const h = pageRobots(index, c);
    expect(h).toContain(`<title>${SEO_RECENSEMENT.title}</title>`);
    expect(h.match(/<title>/g)).toHaveLength(1);
    expect(h).toContain(`<meta name="description" content="${SEO_RECENSEMENT.description}"`);
    expect(h).toContain('<link rel="canonical" href="https://www.les-podcasteur-euses-du-sud.fr/recensement" />');
    expect(h.match(/rel="canonical"/g)).toHaveLength(1);
    expect(h).toContain('<meta property="og:image" content="https://www.les-podcasteur-euses-du-sud.fr/recensement-partage.jpg"');
    expect(h).not.toContain("vignette-partage.jpg\">");
    expect(h).toContain('"@type":"FAQPage"');
    expect(h).toContain('content="index, follow"');
  });

  it("contient le compteur, le plaidoyer, le tableau et les questions fréquentes en clair", () => {
    const h = pageRobots(index, c);
    expect(h).toContain("<strong>312 réponses</strong>");
    expect(h).toContain("1 région représentée");
    expect(h).toContain("ce qui est invisible n'est pas financé");
    expect(h).toContain('<th scope="row">Bretagne</th><td>12</td>');
    for (const f of FAQ_RECENSEMENT) expect(h).toContain(f.q.replace(/"/g, "&quot;"));
    expect(h).toContain('<a href="/recensement/questionnaire">Je réponds</a>');
    expect(h).toContain('<script type="module"');
  });

  it("sous 50 réponses, aucun total : une phrase d'appel à la place, la carte et le tableau restent", () => {
    expect(compteurVisible(49)).toBe(false);
    expect(compteurVisible(50)).toBe(true);
    expect(compteurVisible(12, 10)).toBe(true);
    expect(compteurVisible(0, 0)).toBe(true);
    const h = corpsRobots(lireCompteurs({ total: 49, regions: { bretagne: 12 } }));
    expect(h).not.toContain("49");
    expect(h).not.toContain("région représentée");
    expect(h).toContain(PHRASE_APPEL);
    expect(h).toContain('<th scope="row">Bretagne</th><td>12</td>');
    expect(corpsRobots(lireCompteurs({ total: 49, regions: {} }), 40)).toContain("<strong>49 réponses</strong>");
  });

  it("le seuil vient des réglages, 50 par défaut", () => {
    expect(lireSeuil({ seuil: 120 })).toBe(120);
    expect(lireSeuil({ seuil: 0 })).toBe(0);
    for (const brut of [null, {}, { seuil: "12" }, { seuil: -1 }, { seuil: 2.5 }]) expect(lireSeuil(brut)).toBe(50);
  });

  it("omet les chiffres quand la base n'a pas répondu, sans rien inventer", () => {
    const h = corpsRobots(null);
    expect(h).not.toContain("réponses</strong>");
    expect(h).not.toContain("<table>");
    expect(h).toContain("Pourquoi ce recensement");
  });
});

describe("recensement : réseaux nationaux", () => {
  it("accepte « France entière » sans région et ne garde alors aucune région", () => {
    expect(nettoyerReseau({ ...reseau, portee: "nationale", regions: ["bretagne"] })).toMatchObject({ ok: true, donnees: { portee: "nationale", regions: [] } });
    expect(nettoyerReseau({ ...reseau, portee: "nationale", regions: undefined }).ok).toBe(true);
    expect(nettoyerReseau(reseau)).toMatchObject({ ok: true, donnees: { portee: "regionale", regions: ["bretagne"] } });
    expect(nettoyerReseau({ ...reseau, portee: "regionale", regions: [] }).ok).toBe(false);
    expect(nettoyerReseau({ ...reseau, portee: "mondiale" }).ok).toBe(false);
  });

  it("les affiche à part, sous « Réseaux nationaux », avec « France entière »", () => {
    const base = { ville: null, lien: null, logo: null, role: "signale" as const };
    const national = { ...base, nom: "Réseau national fictif", regions: [], ville: "Paris", portee: "nationale" as const };
    const regional = { ...base, nom: "Réseau breton fictif", regions: ["bretagne"], portee: "regionale" as const };
    expect(couvertureReseau(national)).toBe("France entière");
    expect(couvertureReseau(regional)).toBe("Bretagne");
    const h = corpsRobots(null, 50, [], [national, regional]);
    expect(h).toContain("<h3>Réseaux nationaux</h3>\n<ul><li>Réseau national fictif · France entière · Paris</li></ul>");
    expect(h.indexOf("Réseau breton fictif")).toBeLessThan(h.indexOf("Réseaux nationaux"));
    expect(corpsRobots(null, 50, [], [regional])).not.toContain("Réseaux nationaux");
  });
});
