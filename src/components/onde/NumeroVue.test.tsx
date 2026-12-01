import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import NumeroVue from "./NumeroVue";
import type { NumeroOnde } from "@/lib/onde";

const { evenement } = vi.hoisted(() => ({ evenement: {
  id: "11111111-1111-1111-1111-111111111111", titre: "Atelier-écoute à Marseille",
  date_debut: "2026-12-09T17:30:00Z", date_fin: null, lieu: "Salle fictive", adresse: "Marseille",
  origine: "pds", inscription_activee: true, sous_titre: "Binômes puis écoute <ensemble>.",
  podcasts_invites: [] as { nom_podcast: string; host: string }[],
} }));

vi.mock("@/lib/ondeBlocs", async (original) => ({
  ...await original<object>(),
  useEvenementsChoisis: () => ({ data: [evenement], isLoading: false }),
}));
vi.mock("@/components/home/useHomeData", async (original) => ({
  ...await original<object>(), useHomeProfiles: () => ({ data: [] }),
}));
vi.mock("./EncartDepot", () => ({ default: () => null }));
vi.mock("./PiedNumero", () => ({ default: () => null }));

const numero: NumeroOnde = {
  id: "22222222-2222-2222-2222-222222222222", numero: 99, mois: "2026-12-01", titre: "Numéro fictif",
  chapeau: "", slug: "numero-fictif", couverture_url: null, couverture_alt: null, audio_url: null,
  audio_voix: null, statut: "brouillon", publie_le: null, updated_at: "2026-12-01T16:00:00Z",
  blocs: [{ id: "bloc-test", type: "evenements", rubrique: "Ateliers", evenements: [evenement.id] }],
};
const render = (vue: React.ReactElement) => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(vue);
  return { container };
};
afterEach(() => { evenement.podcasts_invites = []; evenement.sous_titre = "Binômes puis écoute <ensemble>."; });

describe("NumeroVue — format d'un atelier", () => {
  it("reprend le sous-titre sans invités, comme texte et non comme HTML", () => {
    const { container } = render(<MemoryRouter><NumeroVue n={numero} /></MemoryRouter>);
    expect(container.textContent).toContain("LE FORMAT DE LA SOIRÉE");
    expect(container.textContent).toContain("Binômes puis écoute <ensemble>.");
    expect(container.querySelector("ensemble")).toBeNull();
  });

  it("garde seulement les invités lorsque des podcasts sont annoncés", () => {
    evenement.podcasts_invites = [{ nom_podcast: "Voix fictives", host: "Camille Exemple" }];
    const { container } = render(<MemoryRouter><NumeroVue n={numero} /></MemoryRouter>);
    expect(container.textContent).toContain("Voix fictives");
    expect(container.textContent).not.toContain(evenement.sous_titre);
    expect(container.textContent).not.toContain("LE FORMAT DE LA SOIRÉE");
  });

  it("n'affiche pas de format vide", () => {
    evenement.sous_titre = "   ";
    const { container } = render(<MemoryRouter><NumeroVue n={numero} /></MemoryRouter>);
    expect(container.textContent).not.toContain("LE FORMAT DE LA SOIRÉE");
  });
});