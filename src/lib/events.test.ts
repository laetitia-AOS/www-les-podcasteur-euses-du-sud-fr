import { describe, expect, it } from "vitest";
import { delaiArchives, heureParis, horairesParis, isoParis } from "./events";
import { DEPARTEMENTS_PDS, EVENT_TYPE_LABELS, chiffresAccueil, estAtelierEcoutePds, estEvenementVeille, estRendezVousPds, estVedetteAgenda, organisateurLabel, sansOrganisateur } from "@/components/home/useHomeData";

// Atelier-écoute du 9 novembre 2026 : enregistré en heure universelle (17h30–20h30)
const DEBUT = "2026-11-09T17:30:00+00:00";
const FIN = "2026-11-09T20:30:00+00:00";

describe("archives dès la fin, sans attendre la fin du mois", () => {
  const now = Date.parse("2026-12-11T13:50:00Z");
  it("actualise immédiatement un événement déjà terminé ce mois-ci", () => {
    expect(delaiArchives([{ date_debut: "2026-12-10T17:30:00Z", date_fin: "2026-12-10T20:30:00Z" }], now)).toBe(1);
  });
  it("attend la fin réelle d'un événement en cours sur plusieurs jours", () => {
    expect(delaiArchives([{ date_debut: "2026-12-09T08:00:00Z", date_fin: "2026-12-11T14:00:00Z" }], now)).toBe(600001);
  });
  it("sans date de fin, actualise juste après le début", () => {
    expect(delaiArchives([{ date_debut: "2026-12-11T14:00:00Z", date_fin: null }], now)).toBe(600001);
  });
  it("prend la première échéance et ne programme rien sans événement", () => {
    expect(delaiArchives([{ date_debut: "2026-12-11T15:00:00Z" }, { date_debut: "2026-12-11T14:00:00Z" }], now)).toBe(600001);
    expect(delaiArchives([], now)).toBe(false);
  });
});

describe("horaires des événements, à l'heure de Paris", () => {
  it("affiche 18h30–21h30 pour l'atelier du 9 novembre", () => {
    expect(heureParis(DEBUT)).toBe("18h30");
    expect(horairesParis(DEBUT, FIN)).toBe("18h30–21h30");
  });
  it("donne aux données structurées l'heure de Paris avec son décalage", () => {
    expect(isoParis(DEBUT)).toBe("2026-11-09T18:30:00+01:00");
    expect(isoParis("2026-07-09T16:30:00Z")).toBe("2026-07-09T18:30:00+02:00");
  });
  it("affiche le type « Atelier-écoute »", () => {
    expect(EVENT_TYPE_LABELS.apero_ecoute).toBe("Atelier-écoute");
    expect(EVENT_TYPE_LABELS.atelier).toBe("Atelier");
  });
});

describe("chiffres de l'accueil", () => {
  it("compte personnes = podcasteur·euses + acteur·ices + soutiens, podcasts et studios", () => {
    const fiches = [
      ...Array(29).fill({ type_profil: "podcasteur" }),
      ...Array(6).fill({ type_profil: "pro_podcast" }),
      ...Array(2).fill({ type_profil: "soutien" }),
      ...Array(2).fill({ type_profil: "studio" }),
      ...Array(2).fill({ type_profil: "structure_eco" }),
    ];
    expect(chiffresAccueil(fiches)).toEqual({ personnes: 37, podcasts: 29, studios: 2 });
  });
  it("garde 6 départements, le territoire de l'association", () => {
    expect(DEPARTEMENTS_PDS).toBe(6);
  });
});

describe("lot 4 : titres et dates sur plusieurs jours", () => {
  it("titre en casse normale, sans point d'exclamation ni émoji", async () => {
    const { readableTitle } = await import("./events");
    expect(readableTitle("LA CLAQUE PODCAST PARTY !")).toBe("La claque podcast party");
    expect(readableTitle("Apéro-écoute d'avril !")).toBe("Atelier d'écoute d'avril");
    expect(readableTitle("🎧 Apéro/Ecoute")).toBe("Atelier d'écoute");
    expect(readableTitle("Les apéros écoute du Sud")).toBe("Les ateliers d'écoute du Sud");
  });
  it("émojis retirés à l'enregistrement, accents gardés", async () => {
    const { sansEmojis } = await import("./events");
    expect(sansEmojis("Soirée écoute 🎙️✨ à Marseille")).toBe("Soirée écoute à Marseille");
  });
  it("19 et 20 juin affichés « 19–20.06 » et « Du 19 au 20 juin 2026 »", async () => {
    const { jourCourt, dateLongue } = await import("./events");
    expect(jourCourt("2026-06-19T07:00:00Z", "2026-06-20T19:00:00Z")).toBe("19–20.06");
    expect(jourCourt("2026-11-09T17:30:00Z", "2026-11-09T20:30:00Z")).toBe("09.11");
    // Soirée qui finit à minuit : un seul jour
    expect(jourCourt("2026-06-19T07:00:00Z", "2026-06-19T22:00:00Z")).toBe("19.06");
    expect(dateLongue("2026-06-19T07:00:00Z", "2026-06-20T19:00:00Z")).toBe("Du 19 au 20 juin 2026");
  });
});

describe("organisateur affiché sur un événement", () => {
  it("« organisé par PDS » pour un rendez-vous de l'association", () => {
    expect(organisateurLabel({ origine: "pds", propose_par_nom: null })).toBe("organisé par PDS");
    expect(organisateurLabel({ origine: null, propose_par_nom: null })).toBe("organisé par PDS");
  });
  it("« proposé par [nom] » pour un événement proposé par un membre", () => {
    expect(organisateurLabel({ origine: "membre", propose_par_nom: "julien kirsch" })).toBe("proposé par Julien Kirsch");
    expect(organisateurLabel({ origine: "membre", propose_par_nom: null })).toBe("proposé par un membre");
  });
  it("rien du tout pour un événement venu de la veille hebdo", () => {
    expect(organisateurLabel({ origine: "pds", propose_par_nom: "Veille hebdo (Claude)" })).toBe("");
    expect(estEvenementVeille({ origine: "pds", propose_par_nom: "Veille hebdo (Claude)" })).toBe(true);
    expect(estEvenementVeille({ origine: "pds", propose_par_nom: null })).toBe(false);
    expect(estEvenementVeille({ origine: "membre", propose_par_nom: "Veille hebdo (Claude)" })).toBe(false);
  });
  it("rien non plus quand la case « Ce n'est pas PDS qui organise » est cochée", () => {
    expect(organisateurLabel({ origine: "pds", propose_par_nom: null, organisateur_exterieur: true })).toBe("");
    expect(sansOrganisateur({ origine: "pds", propose_par_nom: null, organisateur_exterieur: true })).toBe(true);
    expect(sansOrganisateur({ origine: "pds", propose_par_nom: null, organisateur_exterieur: false })).toBe(false);
    // La case ne concerne pas les propositions de membres : elles gardent « proposé par … »
    expect(sansOrganisateur({ origine: "membre", propose_par_nom: "eddy jatteau", organisateur_exterieur: false })).toBe(false);
    expect(organisateurLabel({ origine: "membre", propose_par_nom: "jatteau", organisateur_exterieur: false })).toBe("proposé par Jatteau");
  });
});

describe("rendez-vous PDS mis en avant dans l'agenda", () => {
  it("met en avant les événements organisés par l'association", () => {
    expect(estRendezVousPds({ origine: "pds", propose_par_nom: null, organisateur_exterieur: false })).toBe(true);
  });
  it("ne met pas en avant la veille, les structures extérieures ni les membres", () => {
    expect(estRendezVousPds({ origine: "pds", propose_par_nom: "Veille hebdo (Claude)", organisateur_exterieur: false })).toBe(false);
    expect(estRendezVousPds({ origine: "pds", propose_par_nom: null, organisateur_exterieur: true })).toBe(false);
    expect(estRendezVousPds({ origine: "membre", propose_par_nom: "Shani Ogan", organisateur_exterieur: false })).toBe(false);
  });
});

describe("case admin « Mettre en avant dans l'agenda »", () => {
  const veille = { origine: "pds", propose_par_nom: "Veille hebdo (Claude)", organisateur_exterieur: true };
  it("affiche en grand un événement extérieur seulement quand la case est cochée", () => {
    expect(estVedetteAgenda({ ...veille, mise_en_avant: false })).toBe(false);
    expect(estVedetteAgenda({ ...veille, mise_en_avant: true })).toBe(true);
    expect(estVedetteAgenda({ origine: "membre", propose_par_nom: "Shani Ogan", mise_en_avant: true })).toBe(true);
  });
  it("garde en grand les rendez-vous de l'association, case cochée ou non", () => {
    expect(estVedetteAgenda({ origine: "pds", propose_par_nom: null, organisateur_exterieur: false, mise_en_avant: false })).toBe(true);
  });
  it("ne fait pas passer un événement mis en avant pour un rendez-vous de l'association", () => {
    expect(estRendezVousPds({ ...veille })).toBe(false);
    expect(organisateurLabel({ ...veille })).toBe("");
  });
});

describe("atelier-écoute de l'association (« La soirée », questions par défaut)", () => {
  it("vrai pour un atelier-écoute organisé par PDS seulement", () => {
    expect(estAtelierEcoutePds({ type: "apero_ecoute", origine: "pds", propose_par_nom: null, organisateur_exterieur: false })).toBe(true);
    expect(estAtelierEcoutePds({ type: "rencontre", origine: "pds", propose_par_nom: null, organisateur_exterieur: false })).toBe(false);
    expect(estAtelierEcoutePds({ type: "apero_ecoute", origine: "pds", propose_par_nom: null, organisateur_exterieur: true })).toBe(false);
    expect(estAtelierEcoutePds({ type: "apero_ecoute", origine: "membre", propose_par_nom: "Shani Ogan", organisateur_exterieur: false })).toBe(false);
  });
});
