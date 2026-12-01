import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import EncartDepot from "./EncartDepot";

vi.mock("@/lib/ondePied", async (original) => ({ ...await original<object>(), useEtatLecteur: () => ({ data: "visiteur" }) }));

describe("EncartDepot", () => {
  it("porte le nouveau texte, première phrase en gras, et garde le lien vers l'espace membre", () => {
    const d = document.createElement("div");
    d.innerHTML = renderToStaticMarkup(<MemoryRouter><EncartDepot /></MemoryRouter>);
    expect(d.querySelector("strong")?.textContent).toBe("L'Onde du Sud, c'est aussi toi.");
    expect(d.textContent).toContain("Depuis ton espace membre, partage un son, une news, une ressource ou un projet : l'équipe choisit ce qu'elle intègre aux prochains numéros, selon ses choix éditoriaux. Dépôts avant le 25 du mois.");
    expect(d.textContent).not.toContain("faite avec les sons de ses membres");
    expect(d.textContent).not.toContain("Ce mois-ci");
    expect(d.querySelector("a")?.getAttribute("href")).toBe("/espace-membre?retour=%2Fonde%2Fdeposer");
  });
});
