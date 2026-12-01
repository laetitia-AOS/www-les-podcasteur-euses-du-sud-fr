// Règles de l'e-mail de L'Onde du Sud (lot 4, gabarit « magazine »), sur un numéro fictif.
import { describe, expect, it } from "vitest";
import {
  versionImages,
  LIEN_INSCRIPTION, ONDE_EXPEDITEUR, ONDE_REPONSE, PHRASE_ABONNE, PHRASE_STOP,
  emailConfirmation, emailNumero, libelleEcoute, resumeBloc, dateCourte, dateCarte, type ContexteEmail, type NumeroEmail,
} from "../../supabase/functions/_shared/onde-email";
import { boutonVieAsso, estBoutonVieAsso, estRendezVousPds, estVieAsso, imageLegere, villeEvenement } from "../../supabase/functions/_shared/onde-gabarit";

const STOCKAGE = "https://abcd.supabase.co/storage/v1/object/public/podcast-thumbnails";
const MEDIA = "https://abcd.supabase.co/functions/v1/onde-media/11111111-1111-1111-1111-111111111111";

describe("dates des événements de L'Onde", () => {
  it("plusieurs jours à Paris : plage sans heure dans les deux formats", () => {
    for (const format of [dateCourte, dateCarte]) {
      expect(format("2027-01-10T23:00:00Z", "2027-01-16T22:59:00Z")).toBe("du lun. 11 au sam. 16 janv.");
      expect(format("2026-12-30T23:00:00Z", "2027-01-02T22:59:00Z")).toBe("du jeu. 31 déc. 2026 au sam. 2 janv. 2027");
      expect(format("2026-11-29T23:00:00Z", "2026-12-02T22:59:00Z")).toBe("du lun. 30 nov. au mer. 2 déc.");
    }
  });
  it("minuit à Paris : pas d'heure, y compris en été", () => {
    expect(dateCourte("2027-01-10T23:00:00Z")).toBe("lun. 11 janv.");
    expect(dateCarte("2027-01-10T23:00:00Z")).toBe("lundi 11 janvier");
    expect(dateCourte("2027-06-10T22:00:00Z")).toBe("ven. 11 juin");
  });
  it("horaire normal inchangé et fin dans le même jour parisien", () => {
    expect(dateCourte("2026-12-15T18:00:00Z", "2026-12-15T20:00:00Z")).toBe("mar. 15 déc. · 19h00");
    expect(dateCarte("2026-12-15T18:00:00Z")).toBe("mardi 15 décembre · 19h00");
  });
});

// Version des photos : secondes de la dernière modification, en base 36
const V = Math.floor(Date.parse("2026-12-01T17:00:00.000Z") / 1000).toString(36);

const numero: NumeroEmail = {
  id: "11111111-1111-1111-1111-111111111111",
  numero: 1,
  mois: "2026-12-01",
  titre: "Le Sud au micro",
  chapeau: "Un mois d'ateliers et de nouvelles voix.",
  slug: "n1-decembre-2026",
  couverture_url: `${MEDIA}/couverture.jpg`,
  couverture_alt: "Trois personnes au micro",
  audio_url: "https://exemple.invalid/numero.mp3",
  audio_duree: 725,
  updated_at: "2026-12-01T17:00:00.000Z",
  blocs: [
    { id: "b1", type: "texte", rubrique: "L'atelier", titre: "Écouter ensemble", texte: "**Le 9 décembre**, on se retrouve pour un *atelier-écoute* à la [Friche](https://exemple.invalid). Venez avec vos extraits préférés, on écoute et on en parle ensemble jusqu'à tard dans la soirée, autour d'un verre." },
    { id: "b2", type: "texte", rubrique: "En bref", texte: "Texte long qui ne doit pas apparaître.", resume: "Résumé choisi par l'équipe." },
    { id: "b3", type: "chiffres", rubrique: "En chiffres", chiffres: [{ valeur: "44", libelle: "membres" }, { valeur: "12", libelle: "podcasts" }] },
    { id: "b4", type: "nouveaux_membres", rubrique: "Bienvenue" },
    { id: "b5", type: "evenements", rubrique: "À l'agenda", evenements: ["e1"] },
  ],
};
const ctx: ContexteEmail = {
  evenements: [{ id: "e1", titre: "Atelier-écoute", date_debut: "2026-12-09T17:30:00Z", lieu: "Marseille", slug: "atelier-ecoute" }],
  podcasts: [],
  membres: { b4: [
    { id: "p1", prenom: "camille", nom: "durand", photo_url: `${STOCKAGE}/p.jpg`, nom_podcast: "Voix du Port", slug: "voix-du-port", type_profil: "podcasteur" },
    { id: "p2", prenom: "eddy", nom: "JATTEAU", photo_url: null, nom_podcast: "—", slug: "eddy-jatteau", type_profil: "pro_podcast" },
  ] },
};
const lien = "https://www.les-podcasteur-euses-du-sud.fr/onde/desinscription?jeton=22222222-2222-2222-2222-222222222222";

describe("e-mail d'un numéro", () => {
  const abonne = emailNumero(numero, ctx, { type: "abonne", lienDesinscription: lien });

  it("transmet la date de fin aux cartes, listes et version texte", () => {
    for (const origine of ["pds", "membre"]) {
      const e = emailNumero(numero, { ...ctx, evenements: [{ ...ctx.evenements[0], origine, date_debut: "2027-01-10T23:00:00Z", date_fin: "2027-01-16T22:59:00Z" }] }, { type: "copie" });
      for (const version of [e.html, e.texte]) {
        expect(version).toContain("du lun. 11 au sam. 16 janv.");
        expect(version).not.toContain("00h00");
      }
    }
  });

  it("reprend le format d'une carte sans invités et échappe son contenu", () => {
    const e = emailNumero(numero, { ...ctx, evenements: [{ ...ctx.evenements[0], origine: "pds", podcasts_invites: [], sous_titre: "Binômes puis écoute <ensemble> & échanges." }] }, { type: "copie" });
    expect(e.html).toContain("LE FORMAT DE LA SOIRÉE");
    expect(e.html).toContain("Binômes puis écoute &lt;ensemble&gt; &amp; échanges.");
    expect(e.html).not.toContain("<ensemble>");
    expect(e.texte).toContain("LE FORMAT DE LA SOIRÉE : Binômes puis écoute <ensemble> & échanges.");
  });

  it("ne rajoute pas le format quand la carte a des invités", () => {
    const e = emailNumero(numero, { ...ctx, evenements: [{ ...ctx.evenements[0], origine: "pds", sous_titre: "Format à ne pas ajouter", podcasts_invites: [{ nom_podcast: "Voix fictives", host: "Camille Exemple" }] }] }, { type: "copie" });
    for (const v of [e.html, e.texte]) {
      expect(v).toContain("Ce qu'on écoutera ensemble");
      expect(v).not.toContain("Format à ne pas ajouter");
      expect(v).not.toContain("LE FORMAT DE LA SOIRÉE");
    }
  });

  it("n'affiche pas de bande de format pour un sous-titre vide", () => {
    const e = emailNumero(numero, { ...ctx, evenements: [{ ...ctx.evenements[0], origine: "pds", sous_titre: "  ", podcasts_invites: [] }] }, { type: "copie" });
    expect(e.html).not.toContain("LE FORMAT DE LA SOIRÉE");
    expect(e.texte).not.toContain("LE FORMAT DE LA SOIRÉE");
  });

  it("porte le lien de désinscription personnel et la phrase du pied, en HTML comme en texte", () => {
    expect(abonne.html).toContain(lien);
    expect(abonne.texte).toContain(lien);
    expect(abonne.html).toContain(PHRASE_ABONNE);
    expect(abonne.texte).toContain(PHRASE_ABONNE);
  });

  it("affiche la durée de la version audio en minutes", () => {
    expect(libelleEcoute(numero)).toBe("Écouter ce numéro (12 min)");
    expect(libelleEcoute({ audio_url: null, audio_duree: null })).toBe("Lire ce numéro");
    expect(abonne.html).toContain("Écouter ce numéro (12 min)");
    expect(abonne.html).toContain("Lire le numéro sur le site");
    expect(abonne.html).toContain("Lire le numéro complet");
  });

  it("reprend le résumé saisi, sinon le début du texte sans mise en forme", () => {
    expect(resumeBloc(numero.blocs[1])).toBe("Résumé choisi par l'équipe.");
    const auto = resumeBloc(numero.blocs[0]);
    expect(auto.startsWith("Le 9 décembre, on se retrouve pour un atelier-écoute à la Friche.")).toBe(true);
    expect(auto.length).toBeLessThanOrEqual(221);
    expect(abonne.html).not.toContain("Texte long qui ne doit pas apparaître");
  });

  it("numérote les blocs et montre membres, événements et chiffres", () => {
    expect(abonne.texte).toContain("01 — L'ATELIER");
    expect(abonne.texte).toContain("Camille Durand (Voix du Port)");
    expect(abonne.texte).toContain("Atelier-écoute — Marseille");
    expect(abonne.texte).toContain("44 membres · 12 podcasts");
  });

  it("reste compatible avec les messageries : 600 px, images avec texte alternatif, aucun audio", () => {
    expect(abonne.html).toContain('width="600"');
    expect(abonne.html).toContain('alt="Trois personnes au micro"');
    expect(abonne.html).toContain('alt="Camille Durand"');
    expect(abonne.html).not.toMatch(/<audio|<script/i);
  });

  it("échappe le texte saisi", () => {
    const e = emailNumero({ ...numero, titre: "<script>alert(1)</script>" }, ctx, { type: "abonne", lienDesinscription: lien });
    expect(e.html).not.toContain("<script>alert");
    expect(e.html).toContain("&lt;script&gt;");
  });
});

describe("copie « [À transférer] »", () => {
  const copie = emailNumero(numero, ctx, { type: "copie" });

  it("a l'objet préfixé", () => {
    expect(copie.objet).toBe("[À transférer] Le Sud au micro — L'Onde du Sud n°1");
  });

  it("n'a aucun lien de désinscription personnel, mais l'inscription et « Réponds STOP »", () => {
    for (const v of [copie.html, copie.texte]) {
      expect(v).not.toContain("desinscription");
      expect(v).not.toContain("Se désinscrire");
      expect(v).toContain("Recevoir L'Onde du Sud chaque mois");
      expect(v).toContain(PHRASE_STOP);
    }
    expect(copie.html).toContain(LIEN_INSCRIPTION.split("#")[0]);
  });
});

describe("e-mail de confirmation", () => {
  it("contient le lien de confirmation et ne recopie rien de ce qui a été saisi", () => {
    const l = "https://www.les-podcasteur-euses-du-sud.fr/onde/confirmer?jeton=33333333-3333-3333-3333-333333333333";
    const e = emailConfirmation(l);
    expect(e.html).toContain(l);
    expect(e.texte).toContain(l);
    expect(e.objet).toBe("Confirme ton inscription à L'Onde du Sud");
  });
});

it("expéditeur et adresse de réponse", () => {
  expect(ONDE_EXPEDITEUR).toBe("L'Onde du Sud <onde@les-podcasteur-euses-du-sud.fr>");
  expect(ONDE_REPONSE).toBe("podcastsdusud@gmail.com");
});

describe("e-mail : nouveaux membres du mois", () => {
  const m = emailNumero(numero, ctx, { type: "abonne", lienDesinscription: lien });
  it("remet en forme les noms (« eddy JATTEAU » → « Eddy Jatteau »)", () => {
    expect(m.html).toContain("Eddy Jatteau");
    expect(m.texte).toContain("Eddy Jatteau");
    expect(m.html).not.toContain("JATTEAU");
  });
  it("sans photo, affiche les initiales", () => {
    expect(m.html).toMatch(/>EJ<\/td>/);
  });
  it("sans photo mais avec pochette, affiche sa version allégée plutôt que les initiales", () => {
    const e = emailNumero(numero, { ...ctx, membres: { b4: [{ id: "p3", prenom: "Alex", nom: "Exemple", photo_url: null, vignette_url: `${STOCKAGE}/pochette.jpg`, nom_podcast: "Voix fictives" }] } }, { type: "copie" });
    expect(e.html).toContain('pochette.jpg?width=144&amp;height=144&amp;resize=cover&amp;quality=70" width="72" height="72" alt="Pochette de Voix fictives"');
    expect(e.html).not.toMatch(/>AE<\/td>/);
  });
  it("la photo de profil reste prioritaire sur la pochette", () => {
    const e = emailNumero(numero, { ...ctx, membres: { b4: [{ id: "p3", prenom: "Alex", nom: "Exemple", photo_url: `${STOCKAGE}/profil.jpg`, vignette_url: `${STOCKAGE}/pochette.jpg`, nom_podcast: "Voix fictives" }] } }, { type: "copie" });
    expect(e.html).toContain('profil.jpg?width=144&amp;height=144&amp;resize=cover&amp;quality=70" width="72" height="72" alt="Alex Exemple"');
    expect(e.html).not.toContain("pochette.jpg");
  });
  it("le nom ouvre la fiche, en HTML comme en texte", () => {
    expect(m.html).toMatch(/<a href="https:\/\/www\.les-podcasteur-euses-du-sud\.fr\/annuaire\/eddy-jatteau[^"]*"[^>]*>Eddy Jatteau<\/a>/);
    expect(m.texte).toMatch(/Eddy Jatteau — https:\/\/www\.les-podcasteur-euses-du-sud\.fr\/annuaire\/eddy-jatteau/);
  });
});

describe("« Ce qui bouge » dans l'e-mail", () => {
  const n: NumeroEmail = {
    ...numero,
    blocs: [
      { id: "a", type: "podcast", rubrique: "À l'écoute", podcast_id: "p9", texte: "Une écoute.", plus_loin_texte: "Le making-of", plus_loin_lien: "https://exemple.invalid/making-of" },
      { id: "b", type: "ce_qui_bouge", rubrique: "Ce qui bouge", titre: "La voix de synthèse arrive", texte: "Texte de fond qui pose le sujet.", resume: "Ce que ça change pour nous.", question: "Et toi, tu en penses quoi ?", source_nom: "CB News", source_lien: "https://www.cbnews.fr/a" },
    ],
  };
  const e = emailNumero(n, { ...ctx, podcasts: [{ id: "p9", nom_podcast: "Voix du Port", slug: "voix-du-port", type_profil: "podcasteur" }] }, { type: "abonne", lienDesinscription: lien });

  it("libellé, titre, résumé et « Lire la suite → » vers le bloc sur la page du numéro ; la question reste sur la page", () => {
    expect(e.html).toContain("01 — Ce qui bouge");
    expect(e.html).toContain("La voix de synthèse arrive");
    expect(e.html).toContain("Ce que ça change pour nous.");
    expect(e.html).toContain("Lire la suite&nbsp;&rarr;");
    expect(e.texte).toContain("Lire la suite : https://www.les-podcasteur-euses-du-sud.fr/onde/n1-decembre-2026?utm_source=onde-du-sud&utm_medium=email&utm_campaign=n1#b02");
    expect(e.html).not.toContain("Et toi, tu en penses quoi ?");
  });

  it("« À l'écoute » sans numéro, avec « Pour aller plus loin »", () => {
    expect(e.texte).toContain("\nÀ L'ÉCOUTE\n");
    expect(e.html).not.toContain("01 — À l&#39;écoute");
    expect(e.texte).toContain("Pour aller plus loin : Le making-of — https://exemple.invalid/making-of");
  });
});

describe("gabarit « magazine » de l'e-mail", () => {
  const P1 = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
  const P2 = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
  const n: NumeroEmail = {
    ...numero,
    blocs: [
      { id: "e", type: "evenements", rubrique: "Les prochains ateliers", titre: "Deux villes, deux soirs", texte: "Speed meeting puis trois podcasts d'ici.", evenements: ["pds", "ext"] },
      { id: "g", type: "images", rubrique: "En images", legende: "Photos : <b>Camille</b> Durand", images: [{ url: `${MEDIA}/a.jpg`, alt: "La salle pendant l'écoute" }, { url: `${MEDIA}/b.jpg`, alt: "Le public" }, { url: `${MEDIA}/c.jpg`, alt: "Les micros" }] },
      { id: "p", type: "podcast", rubrique: "À l'écoute", podcast_id: P1, texte: "Un podcast à écouter d'une traite." },
      { id: "r", type: "podcasts_reseau", rubrique: "Entendu sur Maritima", titre: "Le réseau à l'antenne", podcasts: [
        { podcast_id: P1, texte: "Invitée de la matinale.", lien: "https://exemple.invalid/replay" },
        { podcast_id: P2, texte: "Fiche masquée : ne doit pas sortir." },
        { podcast_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", lien: "javascript:alert(1)" },
      ] },
      { id: "t", type: "trimestre", rubrique: "Le trimestre du collectif", texte: "Un automne chargé.", chiffres: [{ valeur: "44", libelle: "membres" }, { valeur: "12", libelle: "podcasts" }, { valeur: "3", libelle: "ateliers" }, { valeur: "6", libelle: "départements" }] },
      { id: "v", type: "texte", rubrique: "Vie de l'asso", titre: "Adhésion 2027", texte: "L'assemblée générale approche." },
      { id: "d", type: "bouton", rubrique: "Soutenir l'asso", libelle: "Soutenir l'asso par un don", lien: "https://exemple.invalid/don" },
    ],
  };
  const c: ContexteEmail = {
    evenements: [
      { id: "pds", titre: "Apéro-écoute à Marseille", date_debut: "2026-12-09T17:30:00Z", lieu: "Lieu communiqué à l'inscription", slug: "atelier-marseille", origine: "pds", inscription_activee: true,
        podcasts_invites: [{ nom_podcast: "Voix du Port", host: "Camille Durand", vignette_url: "https://ailleurs.invalid/grosse-image.jpg" }] },
      { id: "ext", titre: "Festival Longueur d'ondes", date_debut: "2027-02-03T09:00:00Z", lieu: "Brest", slug: "longueur-d-ondes", origine: "pds", organisateur_exterieur: true },
    ],
    // Seule la fiche P1 est visible : c'est tout ce que la lecture publique renvoie
    podcasts: [{ id: P1, nom_podcast: "Voix du Port", prenom: "camille", nom: "durand", slug: "voix-du-port", type_profil: "podcasteur", city_name: "Marseille 3e Arrondissement", vignette_url: `${STOCKAGE}/pochette.jpg` }],
    membres: {},
  };
  const e = emailNumero(n, c, { type: "abonne", lienDesinscription: lien });

  it("en-tête : logo en adresse absolue du site, nom du réseau, numéro et mois, titre en capitales condensées, bouton vers le site", () => {
    expect(e.html).toContain('src="https://www.les-podcasteur-euses-du-sud.fr/logo-pds-email.png"');
    expect(e.html).toContain("LES PODCASTEUR·EUSES DU SUD");
    expect(e.html).toContain("L'ONDE DU SUD · N°1 · DÉCEMBRE 2026");
    expect(e.html).toMatch(/<h1[^>]*'Arial Black'[^>]*text-transform:uppercase[^>]*>Le Sud au micro<\/h1>/);
    expect(e.html).toContain("Lire le numéro sur le site");
    expect(e.texte).toContain("L'ONDE DU SUD · N°1 · DÉCEMBRE 2026");
  });

  it("n'utilise jamais une image à sa taille d'origine : versions réduites du stockage, images d'ailleurs écartées", () => {
    const sources = [...e.html.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]);
    expect(sources.length).toBeGreaterThanOrEqual(4);
    for (const src of sources) {
      expect(src).toMatch(/\/logo-pds-email\.png$|\/storage\/v1\/render\/image\/public\/.+width=\d+|\/onde-media\/.+\?l=1120(&amp;c=1)?&amp;v=[a-z0-9]+$/);
    }
    expect(e.html).toContain(`${MEDIA}/couverture.jpg?l=1120&amp;v=${V}"`);
    expect(e.html).toContain("/storage/v1/render/image/public/podcast-thumbnails/pochette.jpg?width=240&amp;height=240&amp;resize=cover&amp;quality=70");
    expect(e.html).not.toContain("ailleurs.invalid");
    expect(imageLegere("https://ailleurs.invalid/a.jpg", 120, 120)).toBeNull();
    expect(imageLegere(`${STOCKAGE}/p.jpg`, 72, 72)).toBe("https://abcd.supabase.co/storage/v1/render/image/public/podcast-thumbnails/p.jpg?width=144&height=144&resize=cover&quality=70");
  });

  it("aperçu d'un brouillon : les adresses préparées par le serveur remplacent celles du numéro", () => {
    const b = emailNumero(n, { ...c, images: { [`${MEDIA}/couverture.jpg`]: "https://abcd.supabase.co/storage/v1/render/image/sign/onde/x.jpg?token=t" } }, { type: "abonne", lienDesinscription: lien });
    expect(b.html).toContain("/render/image/sign/onde/x.jpg?token=t");
    expect(b.html).not.toContain(`${MEDIA}/couverture.jpg`);
  });

  it("événement de l'association : carte avec la ville en grand et le bouton « Je m'inscris » ; les autres en liste", () => {
    expect(estRendezVousPds(c.evenements[0])).toBe(true);
    expect(estRendezVousPds(c.evenements[1])).toBe(false);
    expect(estRendezVousPds({ origine: "membre" })).toBe(false);
    expect(villeEvenement({ titre: "Atelier-écoute à Marseille" })).toBe("Marseille");
    expect(villeEvenement({ titre: "Paris Play Festival", adresse: "116 avenue du Président-Kennedy, 75016 Paris" })).toBe("Paris");
    expect(villeEvenement({ titre: "PODCASTHON" })).toBe("");
    expect(e.html).toContain("Je m'inscris à Marseille&nbsp;&rarr;");
    expect(e.html).toContain("mercredi 9 décembre · 18h30");
    expect(e.html).toContain("Atelier d'écoute à Marseille · Lieu communiqué à l'inscription");
    expect(e.html).not.toContain("Je m'inscris à Brest");
    expect(e.html).toMatch(/Festival Longueur d'ondes<\/a><span[^>]*> — Brest<\/span>/);
    expect(e.html).toContain("Deux villes, deux soirs");
    expect(e.html).toContain("Speed meeting puis trois podcasts d'ici.");
  });

  it("avis anonyme juste avant le pied fixe : mêmes liens pour tout le monde, avec les paramètres utm", () => {
    const base = "https://www.les-podcasteur-euses-du-sud.fr/onde/avis?n=11111111-1111-1111-1111-111111111111";
    const utm = "utm_source=onde-du-sud&utm_medium=email&utm_campaign=n1";
    expect(e.html).toContain("Ce numéro t'a plu ?");
    expect(e.html).toContain(`<a href="${base}&amp;v=oui&amp;${utm.replace(/&/g, "&amp;")}"`);
    expect(e.html).toContain(`<a href="${base}&amp;v=bof&amp;${utm.replace(/&/g, "&amp;")}"`);
    expect(e.html).toContain(">👍 Oui</a>");
    expect(e.html).toContain(">👎 Bof</a>");
    expect(e.texte).toContain(`Ce numéro t'a plu ? Oui : ${base}&v=oui&${utm} · Bof : ${base}&v=bof&${utm}`);
    expect(e.html.indexOf("Ce numéro t'a plu ?")).toBeGreaterThan(e.html.indexOf("Lire le numéro complet"));
    expect(e.html.indexOf("Ce numéro t'a plu ?")).toBeLessThan(e.html.lastIndexOf("Recevoir L'Onde chaque mois"));
    // Rien qui désigne la personne : les liens ne changent pas d'un destinataire à l'autre
    const autre = emailNumero(n, c, { type: "abonne", lienDesinscription: "https://www.les-podcasteur-euses-du-sud.fr/onde/desinscription?jeton=99999999-9999-9999-9999-999999999999" });
    const liens = (h: string) => [...h.matchAll(/href="([^"]*\/onde\/avis[^"]*)"/g)].map((m) => m[1]);
    expect(liens(autre.html)).toEqual(liens(e.html));
    expect(liens(e.html)).toHaveLength(2);
  });

  it("galerie de 3 photos : rangée de vignettes carrées, légende sans HTML interprété, pas de « Voir les 3 photos »", () => {
    for (const f of ["a", "b", "c"]) {
      expect(e.html).toMatch(new RegExp(`<img src="[^"]+/${f}\\.jpg\\?l=1120&amp;c=1&amp;v=${V}" width="176" height="176"`));
    }
    expect(e.html).toContain('alt="La salle pendant l\'écoute"');
    expect(e.html).toContain('alt="Les micros"');
    expect(e.html).toContain("Photos : &lt;b&gt;Camille&lt;/b&gt; Durand");
    expect(e.html).not.toMatch(/Voir les \d+ photos/);
    expect(e.html).not.toContain("Voir la photo sur le site");
    expect(e.texte).not.toMatch(/Voir les \d+ photos/);
    expect(e.texte).toContain("Voir les photos sur le site : https://www.les-podcasteur-euses-du-sud.fr/onde/n1-decembre-2026?utm_source=onde-du-sud&utm_medium=email&utm_campaign=n1#b02");
  });

  it("galerie d'une seule photo : grande image inchangée et « Voir la photo sur le site → »", () => {
    const une = emailNumero({ ...numero, blocs: [{ id: "g", type: "images", rubrique: "En images", legende: "Photo : Camille", images: [{ url: `${MEDIA}/a.jpg`, alt: "La salle" }] }] }, c, { type: "abonne", lienDesinscription: lien });
    expect(une.html).toMatch(/<img src="[^"]+\/a\.jpg\?l=1120&amp;v=[a-z0-9]+" width="544" alt="La salle"/);
    expect(une.html).not.toContain("c=1");
    expect(une.html).not.toContain('width="176"');
    expect(une.html).toContain("Voir la photo sur le site&nbsp;&rarr;");
    expect(une.texte).toContain("Voir la photo sur le site : ");
  });

  describe("bloc texte avec image à côté", () => {
    const bloc = { id: "t", type: "texte", rubrique: "Portrait", titre: "Une voix", texte: "Un texte court." };
    const image = { image: `${MEDIA}/portrait.jpg`, image_alt: 'Camille "au" micro', image_credit: "Photo : <i>Alex</i>" };
    const rendu = (b: object) => emailNumero({ ...numero, couverture_url: null, blocs: [b as NumeroEmail["blocs"][number]] }, c, { type: "abonne", lienDesinscription: lien });
    const tableau = /<table[^>]*dir="(ltr|rtl)"[^>]*><tr>\s*<td class="pile" dir="ltr" width="220"[^>]*><a href="[^"]+#b01"><img class="pleine" src="[^"]+\/portrait\.jpg\?l=1120&amp;v=[a-z0-9]+" width="220" alt="Camille &quot;au&quot; micro"/;

    it("à droite par défaut : image en première cellule, table lue de droite à gauche, crédit sans HTML interprété", () => {
      const r = rendu({ ...bloc, ...image });
      expect(tableau.exec(r.html)?.[1]).toBe("rtl");
      expect(r.html).toContain("padding-right:18px;");
      expect(r.html).toContain("Photo : &lt;i&gt;Alex&lt;/i&gt;");
      expect(r.html).toContain("Un texte court.");
      expect(rendu({ ...bloc, ...image, image_position: "droite" }).html).toMatch(/dir="rtl"/);
      expect(rendu({ ...bloc, ...image, image_position: "ailleurs" }).html).toMatch(/dir="rtl"/);
    });
    it("à gauche : table lue de gauche à droite, texte décalé à gauche", () => {
      const r = rendu({ ...bloc, ...image, image_position: "gauche" });
      expect(tableau.exec(r.html)?.[1]).toBe("ltr");
      expect(r.html).toContain("padding-left:18px;");
      expect(r.texte).toContain("Un texte court.");
    });
    it("sans image, ou avec une image qui ne vient pas de l'éditeur : texte seul, aucune colonne", () => {
      for (const b of [bloc, { ...bloc, ...image, image: "https://ailleurs.invalid/portrait.jpg" }]) {
        const r = rendu(b);
        expect(r.html).not.toContain('width="220"');
        expect(r.html).not.toContain("portrait.jpg");
        expect(r.html).toContain("Un texte court.");
      }
    });
  });

  it("« À l'écoute » : pochette de 120 px, nom et créateur·ice, « Écouter … → »", () => {
    expect(e.html).toMatch(/<img src="[^"]+pochette\.jpg\?width=240[^"]*" width="120" height="120" alt="Pochette de Voix du Port"/);
    expect(e.html).toContain("Voix du Port, de Camille Durand");
    expect(e.html).toContain("Écouter Voix du Port&nbsp;&rarr;");
  });

  it("« Podcasts du réseau » : seules les fiches visibles sortent, lien « Réécouter » en https seulement", () => {
    expect(e.html).toContain("Le réseau à l'antenne");
    expect(e.html).toMatch(/pochette\.jpg\?width=112[^"]*" width="56" height="56"/);
    expect(e.html).toContain("Camille Durand · Marseille");
    expect(e.html).toContain("Invitée de la matinale.");
    expect(e.html).toContain('<a href="https://exemple.invalid/replay"');
    expect(e.texte).toContain("Réécouter : https://exemple.invalid/replay");
    for (const v of [e.html, e.texte]) {
      expect(v).not.toContain("Fiche masquée");
      expect(v).not.toContain("javascript:");
    }
  });

  it("un bloc « Podcasts du réseau » sans aucune fiche visible n'apparaît pas", () => {
    const vide = emailNumero({ ...n, blocs: [n.blocs[3]] }, { ...c, podcasts: [] }, { type: "abonne", lienDesinscription: lien });
    expect(vide.html).not.toContain("Entendu sur Maritima");
  });

  it("trimestre : quatre chiffres en grand, deux par ligne", () => {
    const grille = e.html.slice(e.html.indexOf("Le trimestre du collectif"));
    expect((grille.match(/<td width="50%"/g) || []).length).toBe(4);
    expect(e.texte).toContain("44 membres · 12 podcasts · 3 ateliers · 6 départements");
  });

  it("« Vie de l'asso » : panneau orange qui contient le bouton du bloc suivant, sans rubrique à part", () => {
    expect(estVieAsso("Vie de l'asso")).toBe(true);
    expect(estVieAsso("  VIE DE L’ASSO ")).toBe(true);
    expect(estVieAsso("La vie de l'asso en bref")).toBe(false);
    expect(boutonVieAsso(n.blocs, 5)).toBe(6);
    expect(estBoutonVieAsso(n.blocs, 6)).toBe(true);
    expect(estBoutonVieAsso(n.blocs, 4)).toBe(false);
    const panneau = e.html.slice(e.html.indexOf('bgcolor="#F28C28"'));
    expect(panneau).toContain("Adhésion 2027");
    expect(panneau.indexOf("Soutenir l'asso par un don")).toBeGreaterThan(0);
    expect(panneau.indexOf("Soutenir l'asso par un don")).toBeLessThan(panneau.indexOf("Déposer pour L'Onde"));
    expect(e.html).not.toContain("— Soutenir l'asso<");
    expect((e.html.match(/Soutenir l'asso par un don/g) || []).length).toBe(1);
  });

  it("reste en tableaux et styles en ligne, sans mode sombre forcé, avec une version texte complète", () => {
    expect(e.html).not.toMatch(/display:\s*flex|<script|<audio|prefers-color-scheme/i);
    expect(e.html).toContain('width="600"');
    for (const t of ["Deux villes, deux soirs", "Voix du Port, de Camille Durand", "Le réseau à l'antenne", "Adhésion 2027", "Soutenir l'asso par un don : https://exemple.invalid/don", "Se désinscrire"]) {
      expect(e.texte).toContain(t);
    }
  });
});

describe("version des photos (cache des messageries)", () => {
  const sources = (html: string) => [...html.matchAll(/<img[^>]* src="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")).filter((u) => u.includes("/onde-media/"));
  it("ajoute « v » à toutes les photos du numéro, et seulement à elles", () => {
    const e = emailNumero(numero, ctx, { type: "copie" });
    const photos = sources(e.html);
    expect(photos.length).toBeGreaterThanOrEqual(1);
    for (const u of photos) expect(u).toMatch(new RegExp(`\\?l=1120(&c=1)?&v=${V}$`));
    expect(e.html).not.toMatch(/render\/image\/public\/[^"]+v=/);
    expect(e.html).not.toContain(`logo-pds-email.png?`);
  });
  it("change d'adresse quand le numéro est modifié", () => {
    const apres = emailNumero({ ...numero, updated_at: "2026-12-01T17:30:00.000Z" }, ctx, { type: "copie" });
    const avant = emailNumero(numero, ctx, { type: "copie" });
    expect(sources(apres.html)[0]).not.toBe(sources(avant.html)[0]);
    expect(versionImages({ updated_at: "2026-12-01T17:00:00.000Z" })).toBe(V);
  });
  it("sans date de modification : adresse sans version, jamais « v= » vide", () => {
    const e = emailNumero({ ...numero, updated_at: null }, ctx, { type: "copie" });
    expect(e.html).not.toContain("v=\"");
    expect(sources(e.html)[0]).toMatch(/\?l=1120$/);
  });
});
