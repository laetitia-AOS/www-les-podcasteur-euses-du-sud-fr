import { describe, expect, it } from "vitest";
import { faqPourEvenement } from "./faqEvenement";

const atelierPds = { type: "apero_ecoute", origine: "pds", propose_par_nom: null, organisateur_exterieur: false };
const webinaireVeille = { type: "autre", origine: "pds", propose_par_nom: "Veille hebdo (Claude)", organisateur_exterieur: true };

describe("questions fréquentes d'un événement", () => {
  it("atelier-écoute de l'association sans questions écrites : les 4 questions habituelles", () => {
    expect(faqPourEvenement({ ...atelierPds, faq: null })).toHaveLength(4);
  });
  it("webinaire de la veille sans questions écrites : aucune question", () => {
    expect(faqPourEvenement({ ...webinaireVeille, faq: null })).toEqual([]);
  });
  it("aucune question par défaut hors atelier-écoute de l'association", () => {
    // Autre type de rendez-vous PDS
    expect(faqPourEvenement({ ...atelierPds, type: "rencontre", faq: null })).toEqual([]);
    // Atelier-écoute avec la case « Ce n'est pas PDS qui organise »
    expect(faqPourEvenement({ ...atelierPds, organisateur_exterieur: true, faq: null })).toEqual([]);
    // Atelier-écoute proposé par un membre
    expect(faqPourEvenement({ type: "apero_ecoute", origine: "membre", propose_par_nom: "Shani Ogan", organisateur_exterieur: false, faq: null })).toEqual([]);
  });
  it("événement avec des questions écrites par l'équipe : les siennes, quel que soit l'organisateur", () => {
    const faq = [{ q: "Parking ?", r: "Oui, rue de Lodi." }, { q: "Vide", r: "" }];
    expect(faqPourEvenement({ ...webinaireVeille, faq })).toEqual([{ q: "Parking ?", r: "Oui, rue de Lodi." }]);
    expect(faqPourEvenement({ ...atelierPds, faq })).toEqual([{ q: "Parking ?", r: "Oui, rue de Lodi." }]);
  });
});
