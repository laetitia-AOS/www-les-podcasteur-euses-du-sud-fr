import { describe, expect, it } from "vitest";
import { fichesARetirer } from "./fichesPersonne";

const fiches = [
  { id: "profil", email: "alix@exemple.fr", nom_podcast: "—", visible_sans_adhesion: true },
  { id: "podcast1", email: "Alix@Exemple.fr ", nom_podcast: "Podcast fictif", visible_sans_adhesion: true },
  { id: "podcast2", email: "alix@exemple.fr", nom_podcast: "Second podcast fictif", visible_sans_adhesion: true },
  { id: "studio", email: "alix@exemple.fr", nom_podcast: "Studio fictif", visible_sans_adhesion: true },
  { id: "profil-adherent", email: "sam@exemple.fr", nom_podcast: "—", visible_sans_adhesion: false },
  { id: "autre", email: "sam@exemple.fr", nom_podcast: "Autre podcast fictif", visible_sans_adhesion: false },
];

describe("retirer une fiche de l'annuaire", () => {
  it("retire les podcasts et le studio avec le profil provisoire visible en attente d'adhésion", () => {
    expect(fichesARetirer(fiches, fiches[0]).sort()).toEqual(["podcast1", "podcast2", "profil", "studio"]);
  });

  it("retire un seul podcast sans masquer le profil, l'autre podcast ni le studio", () => {
    expect(fichesARetirer(fiches, fiches[1])).toEqual(["podcast1"]);
  });

  it("retire un studio seul", () => {
    expect(fichesARetirer(fiches, fiches[3])).toEqual(["studio"]);
  });

  it("retire seul le profil provisoire d'une personne déjà adhérente", () => {
    expect(fichesARetirer(fiches, fiches[4])).toEqual(["profil-adherent"]);
  });

  it("ne touche jamais aux fiches d'une autre adresse", () => {
    expect(fichesARetirer(fiches, fiches[0])).not.toContain("profil-adherent");
    expect(fichesARetirer(fiches, fiches[0])).not.toContain("autre");
  });
});
