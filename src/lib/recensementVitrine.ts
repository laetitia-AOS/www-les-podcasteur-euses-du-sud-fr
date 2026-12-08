// « On se compte » : textes de la page /recensement, lecture des compteurs et version lisible sans JavaScript.
// Aucune dépendance au navigateur : ce fichier est aussi lu à la fabrication du site (vite.config.ts) pour écrire
// la page servie aux robots, afin que le plaidoyer, les chiffres et les questions fréquentes ne divergent jamais.
import { CHEMIN_QUESTIONNAIRE, CHEMIN_RECENSEMENT, GROUPES_REGIONS, REGIONS, SITE_RECENSEMENT } from "../../supabase/functions/_shared/recensement";

export const TITRE_RECENSEMENT = "On se compte";
export const SOUS_TITRE_RECENSEMENT = "Le recensement du podcast indépendant";
export const SIGNATURE_RECENSEMENT =
  "Porté par les Podcasteur·euses du Sud et Les Podcasts des Outre-mer, en partenariat avec PodOuest et tous les réseaux qui veulent se joindre.";

/** Textes fournis mot pour mot par l'association : ne pas les réécrire sans demande. */
export const SEO_RECENSEMENT = {
  title: "On se compte – Le recensement du podcast indépendant",
  description:
    "Recensement national et anonyme des producteurs et productrices de podcasts indépendants, en région et en Outre-mer. 8-9 minutes pour donner du poids à la filière.",
  image: `${SITE_RECENSEMENT}/recensement-partage.jpg`,
  imageAlt: "On se compte, le recensement du podcast indépendant",
} as const;

export const POURQUOI_RECENSEMENT = [
  "Quand on demande des aides pour le podcast à une Région, une DRAC ou une Ville, on nous demande combien nous sommes. Personne ne sait répondre. Les chiffres officiels s'appuient surtout sur des auteurs installés et franciliens. Les indépendants, les associations, les podcasteurs en région et en Outre-mer restent invisibles, et ce qui est invisible n'est pas financé.",
  "Ce recensement sert toute la filière : obtenir des aides adaptées, des studios accessibles, des tarifs justes, et une place à la table quand les décisions se prennent. Plus on est nombreux, plus on pèse.",
] as const;

export const PHRASE_CARTE = "La carte compte toutes les réponses anonymes. La liste montre celles et ceux qui ont choisi d'être visibles.";

export const FAQ_RECENSEMENT = [
  { q: "Qui porte ce recensement ?", a: "Les Podcasteur·euses du Sud et Les Podcasts des Outre-mer, en partenariat avec PodOuest et tous les réseaux de podcasteurs qui veulent se joindre à la démarche." },
  { q: "Est-ce anonyme ?", a: "Oui. Les réponses ne contiennent ni nom, ni e-mail, ni adresse IP. Les formulaires « Être visible » et « Recevoir les résultats » sont séparés et facultatifs." },
  { q: "Combien de temps ça prend ?", a: "8 à 9 minutes." },
  { q: "Je ne vis pas en Région Sud, je peux répondre ?", a: "Oui, le recensement est national, Outre-mer compris." },
  { q: "À quoi serviront les résultats ?", a: "À chiffrer la filière pour défendre des aides adaptées auprès des Régions, des DRAC et des Villes. Un rapport sera publié et cosigné par les réseaux partenaires." },
  { q: "Je suis un réseau de podcasteurs, comment participer ?", a: "Ajoute ton réseau via le formulaire ; nous te contactons pour devenir partenaire." },
] as const;

/** Sous ce nombre de réponses, le site n'affiche pas le total : une phrase d'appel le remplace. Réglable dans l'admin (Réglages). */
export const SEUIL_COMPTEUR_DEFAUT = 50;
export const PHRASE_APPEL = "Les premières voix se comptent. Sois parmi elles.";
/** Seuil lu dans l'état public du recensement ; toute valeur absente ou incohérente revient à 50. */
export const lireSeuil = (brut: unknown): number => {
  const s = brut && typeof brut === "object" && !Array.isArray(brut) ? (brut as Record<string, unknown>).seuil : undefined;
  return typeof s === "number" && Number.isInteger(s) && s >= 0 && s <= 100000 ? s : SEUIL_COMPTEUR_DEFAUT;
};
/** Le total ne s'affiche (page, accueil, version pour les robots) qu'à partir du seuil. La carte, elle, se remplit dès la première réponse. */
export const compteurVisible = (total: number, seuil: number = SEUIL_COMPTEUR_DEFAUT): boolean => total >= seuil;

export type Compteurs = { total: number; regions: Record<string, number> };
export type PodcastRecense = { nom_podcast: string; lien_ecoute: string; region: string };
export type ReseauPublic = { nom: string; regions: string[]; ville: string | null; lien: string | null; role: "co_porteur" | "partenaire" | "signale"; logo: string | null; portee?: "regionale" | "nationale" };

const nomRecherche = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr").trim();
/** Même regroupement pour la page et le HTML sans JavaScript ; recherche uniquement sur le nom. */
export const groupesPodcasts = (podcasts: PodcastRecense[], recherche = "") => {
  const terme = nomRecherche(recherche);
  return GROUPES_REGIONS.flatMap((g) => REGIONS.filter((r) => r.groupe === g.groupe))
    .map((region) => ({ region, liste: podcasts.filter((p) => p.region === region.v && /^https?:\/\//i.test(p.lien_ecoute) && nomRecherche(p.nom_podcast).includes(terme)) }))
    .filter((g) => g.liste.length > 0);
};

const entier = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);

/** Ce que renvoie la base, ramené à des nombres et aux régions connues (toute autre clé est ignorée). */
export const lireCompteurs = (brut: unknown): Compteurs => {
  const o = brut && typeof brut === "object" && !Array.isArray(brut) ? (brut as Record<string, unknown>) : {};
  const r = o.regions && typeof o.regions === "object" && !Array.isArray(o.regions) ? (o.regions as Record<string, unknown>) : {};
  const regions: Record<string, number> = {};
  for (const { v } of REGIONS) { const n = entier(r[v]); if (n) regions[v] = n; }
  return { total: entier(o.total), regions };
};

/** Régions et territoires d'Outre-mer qui comptent au moins une réponse (Monaco et l'étranger ne sont pas des régions). */
export const regionsRepresentees = (c: Compteurs): number => REGIONS.filter((r) => r.groupe !== "autre" && c.regions[r.v] > 0).length;

const nombre = (n: number) => n.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ");
export const texteReponses = (n: number) => `${nombre(n)} réponse${n > 1 ? "s" : ""}`;
export const texteRegions = (n: number) => `${n} région${n > 1 ? "s" : ""} représentée${n > 1 ? "s" : ""}`;

/** Teinte d'une zone de la carte : 0 sans réponse, puis 4 paliers jusqu'à la région la plus représentée. Dès 1 réponse, la zone est colorée. */
export const NIVEAUX_CARTE = 4;
export const niveauCarte = (n: number, max: number): number => (n <= 0 || max <= 0 ? 0 : Math.min(NIVEAUX_CARTE, Math.max(1, Math.ceil((n / max) * NIVEAUX_CARTE))));
export const maxCarte = (c: Compteurs): number => Math.max(0, ...REGIONS.filter((r) => r.groupe !== "autre").map((r) => c.regions[r.v] || 0));

/** Lignes du tableau « Région – réponses », groupées (métropole, Outre-mer, ailleurs). */
export const lignesTableau = (c: Compteurs) =>
  GROUPES_REGIONS.map((g) => ({ titre: g.l, lignes: REGIONS.filter((r) => r.groupe === g.groupe).map((r) => ({ v: r.v, l: r.l, n: c.regions[r.v] || 0 })) }));

const OUTREMER = REGIONS.filter((r) => r.groupe === "outremer").map((r) => r.v);
/** Régions couvertes par un réseau, en clair (« Outre-mer » quand tous les territoires y sont). */
export const libelleRegions = (regions: readonly string[]): string => {
  const tout = OUTREMER.every((v) => regions.includes(v));
  const noms = REGIONS.filter((r) => regions.includes(r.v) && !(tout && r.groupe === "outremer")).map((r) => r.l);
  return [...noms, ...(tout ? ["Outre-mer"] : [])].join(", ");
};

export const COUVERTURE_NATIONALE = "France entière";
export const estNational = (r: { portee?: string | null }): boolean => r.portee === "nationale";
/** Couverture d'un réseau en clair : « France entière » pour un réseau national, sinon ses régions. */
export const couvertureReseau = (r: { portee?: string | null; regions: readonly string[] }): string => (estNational(r) ? COUVERTURE_NATIONALE : libelleRegions(r.regions));

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const faqRecensementLd = () => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_RECENSEMENT.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

const ligneReseau = (r: ReseauPublic) =>
  `<li>${r.lien && /^https?:\/\//i.test(r.lien) ? `<a href="${esc(r.lien)}">${esc(r.nom)}</a>` : esc(r.nom)} · ${esc([couvertureReseau(r), r.ville].filter(Boolean).join(" · "))}</li>`;

/** Contenu de la page pour un robot qui n'exécute pas le JavaScript. Sans compteurs (lecture impossible), les chiffres sont omis. */
export const corpsRobots = (c: Compteurs | null, seuil: number = SEUIL_COMPTEUR_DEFAUT, podcasts: PodcastRecense[] = [], reseaux: ReseauPublic[] = []): string => {
  const chiffres = c && compteurVisible(c.total, seuil)
    ? `<p><strong>${esc(texteReponses(c.total))}</strong> · ${esc(texteRegions(regionsRepresentees(c)))}</p>`
    : `<p>${esc(PHRASE_APPEL)}</p>`;
  const tableau = c
    ? `<h2>Les réponses par région</h2><table><caption>Région – réponses</caption><thead><tr><th scope="col">Région</th><th scope="col">Réponses</th></tr></thead><tbody>${lignesTableau(c)
        .flatMap((g) => g.lignes)
        .map((l) => `<tr><th scope="row">${esc(l.l)}</th><td>${l.n}</td></tr>`)
        .join("")}</tbody></table><p>${esc(PHRASE_CARTE)}</p>`
    : "";
  return `<main style="max-width:70ch;margin:0 auto;padding:24px">
<h1>${esc(TITRE_RECENSEMENT)} <span>– ${esc(SOUS_TITRE_RECENSEMENT)}</span></h1>
<p>${esc(SIGNATURE_RECENSEMENT)}</p>
${chiffres}
<p><a href="${CHEMIN_QUESTIONNAIRE}">Je réponds</a></p>
${tableau}
<h2>Pourquoi ce recensement</h2>
${POURQUOI_RECENSEMENT.map((p) => `<p>${esc(p)}</p>`).join("\n")}
<h2>Les réseaux de podcasteurs en France</h2>
<ul>${reseaux.filter((r) => !estNational(r)).map(ligneReseau).join("")}</ul>
${reseaux.some(estNational) ? `<h3>Réseaux nationaux</h3>\n<ul>${reseaux.filter(estNational).map(ligneReseau).join("")}</ul>` : ""}
<p><a href="#rec-reseaux">Ajoute ton réseau</a></p>
<h2>Les podcasts recensés</h2>
${groupesPodcasts(podcasts).map(({ region, liste }) => `<details><summary>${esc(region.l)} · ${liste.length} podcast${liste.length > 1 ? "s" : ""}</summary><ul>${liste.map((p) => `<li><a href="${esc(p.lien_ecoute)}" rel="noopener nofollow">${esc(p.nom_podcast)}</a></li>`).join("")}</ul></details>`).join("\n")}
<h2>Questions fréquentes</h2>
${FAQ_RECENSEMENT.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("\n")}
<p><a href="${CHEMIN_QUESTIONNAIRE}">Je réponds</a></p>
</main>`;
};

/**
 * Page /recensement écrite à la fabrication du site : l'en-tête de index.html avec le titre, la description,
 * l'image et les questions fréquentes de la page, et son contenu en clair dans la zone que l'application remplace à l'ouverture.
 */
export const pageRobots = (indexHtml: string, c: Compteurs | null, seuil: number = SEUIL_COMPTEUR_DEFAUT, podcasts: PodcastRecense[] = [], reseaux: ReseauPublic[] = []): string => {
  const { title, description, image, imageAlt } = SEO_RECENSEMENT;
  const url = `${SITE_RECENSEMENT}${CHEMIN_RECENSEMENT}`;
  const meta = (html: string, attr: string, cle: string, valeur: string) =>
    html.replace(new RegExp(`(<meta\\s+${attr}="${cle}"\\s+content=")[^"]*(")`), (_m, a: string, b: string) => `${a}${esc(valeur)}${b}`);
  let h = indexHtml.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  for (const [attr, cle, valeur] of [
    ["name", "description", description], ["property", "og:title", title], ["property", "og:description", description],
    ["property", "og:image", image], ["property", "og:image:alt", imageAlt], ["name", "twitter:title", title],
    ["name", "twitter:description", description], ["name", "twitter:image", image],
  ] as const) h = meta(h, attr, cle, valeur);
  const tete = `<link rel="canonical" href="${url}" />\n    <meta property="og:url" content="${url}" />\n    <script type="application/ld+json" data-seo-head="true">${JSON.stringify(faqRecensementLd()).replace(/</g, "\\u003c")}</script>\n  </head>`;
  h = h.replace("</head>", tete);
  return h.replace(/<div id="root">\s*<\/div>/, `<div id="root">${corpsRobots(c, seuil, podcasts, reseaux)}</div>`);
};
