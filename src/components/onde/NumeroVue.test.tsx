import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import NumeroVue from "./NumeroVue";
import type { NumeroOnde } from "@/lib/onde";

const { membre, evenement } = vi.hoisted(() => ({ membre: {
  id: "33333333-3333-3333-3333-333333333333", prenom: "Alex", nom: "Exemple", photo_url: null as string | null,
  vignette_url: null as string | null, nom_podcast: "Voix fictives", ville: "Marseille", slug: "voix-fictives", type_profil: "podcasteur",
}, evenement: {
  id: "11111111-1111-1111-1111-111111111111", titre: "Atelier-écoute à Marseille",
  date_debut: "2026-12-09T17:30:00Z", date_fin: null as string | null, lieu: "Salle fictive", adresse: "Marseille",
  origine: "pds", inscription_activee: true, sous_titre: "Binômes puis écoute <ensemble>.",
  podcasts_invites: [] as { nom_podcast: string; host: string }[],
} }));

vi.mock("@/lib/ondeBlocs", async (original) => ({
  ...await original<object>(),
  useEvenementsChoisis: () => ({ data: [evenement], isLoading: false }),
  useNouveauxMembres: () => ({ data: [membre], isLoading: false }),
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
afterEach(() => { evenement.podcasts_invites = []; evenement.sous_titre = "Binômes puis écoute <ensemble>."; evenement.date_debut = "2026-12-09T17:30:00Z"; evenement.date_fin = null; membre.photo_url = null; membre.vignette_url = null; });

describe("NumeroVue — dates de l'agenda", () => {
  it("plusieurs jours : plage parisienne sans heure", () => {
    evenement.date_debut = "2027-01-10T23:00:00Z";
    evenement.date_fin = "2027-01-16T22:59:00Z";
    const { container } = render(<MemoryRouter><NumeroVue n={numero} /></MemoryRouter>);
    expect(container.querySelector("time")?.textContent).toBe("du lun. 11 au sam. 16 janv.");
  });
  it("minuit : date sans heure", () => {
    evenement.date_debut = "2027-01-10T23:00:00Z";
    const { container } = render(<MemoryRouter><NumeroVue n={numero} /></MemoryRouter>);
    expect(container.querySelector("time")?.textContent).toBe("lundi 11 janvier");
  });
  it("horaire normal inchangé", () => {
    evenement.date_debut = "2026-12-15T18:00:00Z";
    const { container } = render(<MemoryRouter><NumeroVue n={numero} /></MemoryRouter>);
    expect(container.querySelector("time")?.textContent).toBe("mardi 15 décembre · 19h00");
  });
});

describe("NumeroVue — image des nouveaux membres", () => {
  const nouveaux: NumeroOnde = { ...numero, blocs: [{ id: "nouveaux", type: "nouveaux_membres", rubrique: "Nouveaux membres", mois: "2026-11-01" }] };
  it("sans photo mais avec pochette, affiche la pochette allégée et pas les initiales", () => {
    membre.vignette_url = "https://abcd.supabase.co/storage/v1/object/public/podcast-thumbnails/pochette.jpg";
    const { container } = render(<MemoryRouter><NumeroVue n={nouveaux} /></MemoryRouter>);
    const image = container.querySelector('img[alt="Pochette de Voix fictives"]');
    expect(image?.getAttribute("src")).toContain("/render/image/public/podcast-thumbnails/pochette.jpg?width=600");
    expect(container.querySelector("li")?.textContent).not.toContain("AE");
  });
  it("sans photo ni pochette, conserve les initiales", () => {
    const { container } = render(<MemoryRouter><NumeroVue n={nouveaux} /></MemoryRouter>);
    expect(container.querySelector("li img")).toBeNull();
    expect(container.querySelector("li")?.textContent).toContain("AE");
  });
  it("garde la photo de profil prioritaire", () => {
    membre.photo_url = "https://abcd.supabase.co/storage/v1/object/public/podcast-thumbnails/profil.jpg";
    membre.vignette_url = "https://abcd.supabase.co/storage/v1/object/public/podcast-thumbnails/pochette.jpg";
    const { container } = render(<MemoryRouter><NumeroVue n={nouveaux} /></MemoryRouter>);
    expect(container.querySelector('li img[alt="Alex Exemple"]')?.getAttribute("src")).toContain("profil.jpg");
    expect(container.querySelector('img[alt="Pochette de Voix fictives"]')).toBeNull();
  });
});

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
describe("NumeroVue — image à côté du texte", () => {
  const MEDIA = "https://abcd.supabase.co/functions/v1/onde-media/22222222-2222-2222-2222-222222222222";
  const vue = (plus: object) => render(<MemoryRouter><NumeroVue n={{ ...numero, blocs: [{ id: "texte", type: "texte", rubrique: "Portrait", titre: "Une voix", texte: "Un texte court.", ...plus }] }} /></MemoryRouter>).container;
  const image = { image: `${MEDIA}/portrait.jpg`, image_alt: "Camille au micro", image_credit: "Photo : Alex" };
  it("à droite par défaut : image après le texte sur ordinateur, crédit dessous", () => {
    const figure = vue(image).querySelector("figure");
    expect(figure?.className).toContain("md:order-2");
    expect(figure?.querySelector("img")?.getAttribute("alt")).toBe("Camille au micro");
    expect(figure?.querySelector("img")?.getAttribute("src")).toContain("portrait.jpg");
    expect(figure?.querySelector("figcaption")?.textContent).toBe("Photo : Alex");
  });
  it("à gauche : image avant le texte", () => {
    const c = vue({ ...image, image_position: "gauche" });
    expect(c.querySelector("figure")?.className).not.toContain("md:order-2");
    expect(c.textContent).toContain("Un texte court.");
  });
  it("sans image : texte seul", () => {
    const c = vue({});
    expect(c.querySelector("figure")).toBeNull();
    expect(c.querySelector('img[src*="onde-media"]')).toBeNull();
    expect(c.textContent).toContain("Un texte court.");
  });
});

describe("NumeroVue — galerie", () => {
  const MEDIA = "https://abcd.supabase.co/functions/v1/onde-media/22222222-2222-2222-2222-222222222222";
  const vue = (noms: string[]) => render(<MemoryRouter><NumeroVue n={{ ...numero, blocs: [{ id: "galerie", type: "images", rubrique: "En images", legende: "Photos : Alex", images: noms.map((x) => ({ url: `${MEDIA}/${x}.jpg`, alt: `Photo ${x}` })) }] }} /></MemoryRouter>).container;
  it("une photo : en grand, sans rangée", () => {
    const c = vue(["a"]);
    expect(c.querySelector("figure ul")).toBeNull();
    expect(c.querySelectorAll("figure img")).toHaveLength(1);
    expect(c.querySelector("figure img")?.className).not.toContain("aspect-square");
    expect(c.querySelector("figcaption")?.textContent).toBe("Photos : Alex");
  });
  it("trois photos : rangée de vignettes carrées, légende dessous", () => {
    const c = vue(["a", "b", "c"]);
    const vignettes = c.querySelectorAll("figure ul li img");
    expect(vignettes).toHaveLength(3);
    vignettes.forEach((v) => expect(v.className).toContain("aspect-square"));
    expect(vignettes[2].getAttribute("alt")).toBe("Photo c");
    expect(c.textContent).not.toMatch(/Voir les \d+ photos/);
    expect(c.querySelector("figcaption")?.textContent).toBe("Photos : Alex");
  });
});

describe("NumeroVue — avis en fin de numéro", () => {
  it("« Ce numéro t'a plu ? » avec deux liens vers /onde/avis, sans rien d'autre que le numéro et la réponse", () => {
    const { container } = render(<MemoryRouter><NumeroVue n={numero} /></MemoryRouter>);
    expect(container.textContent).toContain("Ce numéro t'a plu ?");
    const liens = [...container.querySelectorAll('a[href^="/onde/avis"]')];
    expect(liens.map((a) => a.getAttribute("href"))).toEqual([`/onde/avis?n=${numero.id}&v=oui`, `/onde/avis?n=${numero.id}&v=bof`]);
    expect(liens.map((a) => a.textContent)).toEqual(["👍 Oui", "👎 Bof"]);
  });
  it("absent de la version PDF", () => {
    const { container } = render(<MemoryRouter><NumeroVue n={numero} impression /></MemoryRouter>);
    expect(container.querySelector('a[href^="/onde/avis"]')).toBeNull();
  });
});
