// L'Onde du Sud : règles du gabarit « magazine », partagées par la page d'un numéro, le PDF et l'e-mail.
// Module sans dépendance (fonctions serveur Deno et site).

const plat = (s?: string | null) =>
  (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Le bloc dont l'étiquette de rubrique est « Vie de l'asso » s'affiche en panneau orange (page et e-mail). */
export const estVieAsso = (rubrique?: string | null) => plat(rubrique) === "vie de l asso";

/**
 * Indice du bloc « Bouton » rangé dans le panneau orange : celui qui suit directement le bloc « Vie de l'asso ».
 * Renvoie -1 s'il n'y en a pas. Le bouton garde son ancre (#b15) mais n'a pas de rubrique à lui.
 */
export const boutonVieAsso = (blocs: ReadonlyArray<{ type: string; rubrique?: string }>, i: number): number =>
  estVieAsso(blocs[i]?.rubrique) && blocs[i + 1]?.type === "bouton" ? i + 1 : -1;
/** Vrai si ce bloc « Bouton » est affiché dans le panneau orange du bloc précédent. */
export const estBoutonVieAsso = (blocs: ReadonlyArray<{ type: string; rubrique?: string }>, i: number): boolean =>
  i > 0 && boutonVieAsso(blocs, i - 1) === i;

type Organisation = { origine?: string | null; propose_par_nom?: string | null; organisateur_exterieur?: boolean | null };
/** Vrai rendez-vous de l'association (ni veille, ni « Ce n'est pas PDS qui organise », ni proposition d'un·e membre) : carte avec « Je m'inscris ». */
export const estRendezVousPds = (e: Organisation) =>
  (e.origine ?? "pds") === "pds" && !e.organisateur_exterieur && !(e.propose_par_nom || "").trim();

/** Ville d'un événement : lue dans l'adresse (« 13003 Marseille »), sinon à la fin du titre (« Atelier-écoute à Nice »). */
export const villeEvenement = (e: { adresse?: string | null; titre?: string | null }): string => {
  const a = (e.adresse || "").trim();
  const m = a.match(/\d{5}\s+([^,]+)$/);
  if (m) return m[1].trim();
  if (/marseille/i.test(a)) return "Marseille";
  const t = /\sà\s+(\p{Lu}[\p{L}'’-]*(?:[ -]\p{Lu}[\p{L}'’-]*){0,3})\s*$/u.exec((e.titre || "").trim());
  return t ? t[1] : "";
};

/** Plage de jours civils à Paris, sans heures ; null pour un événement d'une seule journée. */
export const plageDatesOnde = (debut: string, fin?: string | null): string | null => {
  const d = new Date(debut);
  const f = fin ? new Date(fin) : null;
  if (!f || isNaN(d.getTime()) || isNaN(f.getTime()) || f < d) return null;
  const options = { timeZone: "Europe/Paris" };
  const jour = (date: Date) => date.toLocaleDateString("fr-CA", options);
  if (jour(d) === jour(f)) return null;
  const mois = (date: Date) => date.toLocaleDateString("fr-CA", { ...options, year: "numeric", month: "2-digit" });
  const annee = (date: Date) => date.toLocaleDateString("fr-FR", { ...options, year: "numeric" });
  const changeAnnee = annee(d) !== annee(f);
  const premier = d.toLocaleDateString("fr-FR", {
    ...options, weekday: "short", day: "numeric", ...(mois(d) !== mois(f) ? { month: "short" } : {}),
    ...(changeAnnee ? { year: "numeric" } : {}),
  });
  const dernier = f.toLocaleDateString("fr-FR", {
    ...options, weekday: "short", day: "numeric", month: "short", ...(changeAnnee ? { year: "numeric" } : {}),
  });
  return `du ${premier} au ${dernier}`;
};

/** Minuit à Paris n'est pas un horaire annoncé. */
export const minuitParis = (iso: string): boolean => {
  const d = new Date(iso);
  return !isNaN(d.getTime()) && d.toLocaleTimeString("fr-FR", {
    timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }) === "00:00";
};

// ——— Images légères (e-mail) ———
// Jamais une image à sa taille d'origine dans un e-mail : le stockage sert une version réduite, environ deux fois la taille affichée.

const RE_PUBLIC = /^(https:\/\/[a-z0-9-]+\.supabase\.co)\/storage\/v1\/object\/public\/([A-Za-z0-9_-]+\/[A-Za-z0-9_./%-]+)$/;
const RE_ONDE = /^https:\/\/[a-z0-9-]+\.supabase\.co\/functions\/v1\/onde-media\/(?:depots\/)?[0-9a-f-]{36}\/[A-Za-z0-9_-]+\.(?:jpg|png|webp)$/;

/** Largeur (en pixels) des photos d'un numéro servies réduites par « onde-media » (?l=1120) : deux fois les 560 px de l'e-mail. */
export const LARGEUR_PHOTO_EMAIL = 1120;
export const QUALITE_PHOTO_EMAIL = 60;

/** Côté (en pixels) des vignettes carrées d'une galerie servies par « onde-media » (?l=1120&c=1) : deux fois les 176 px de l'e-mail. */
export const COTE_VIGNETTE_EMAIL = 352;

/** Image à côté du texte : à droite, sauf choix « gauche ». */
export const positionImage = (p?: string | null): "gauche" | "droite" => (p === "gauche" ? "gauche" : "droite");
/** Une galerie de 2 photos ou plus s'affiche en rangée de vignettes carrées (page et e-mail). */
export const GALERIE_PAR_LIGNE = 3;

/** Vrai pour une photo d'un numéro (couverture, galerie), servie par « onde-media ». */
export const estPhotoOnde = (url?: string | null): url is string => !!url && RE_ONDE.test(url);

/**
 * Adresse de la version réduite d'une image, ou null si elle ne vient pas du stockage du site
 * (dans ce cas l'e-mail ne l'affiche pas : texte ou pastille à la place).
 * « largeur » et « hauteur » : taille affichée ; la version servie fait le double, recadrée au centre.
 */
export const imageLegere = (url: string | null | undefined, largeur: number, hauteur?: number): string | null => {
  const u = (url || "").trim();
  const m = RE_PUBLIC.exec(u);
  if (m) return `${m[1]}/storage/v1/render/image/public/${m[2]}?width=${largeur * 2}${hauteur ? `&height=${hauteur * 2}&resize=cover` : ""}&quality=70`;
  // Photo d'un numéro : version réduite ; avec une hauteur, vignette carrée recadrée au centre (galerie en rangée)
  if (RE_ONDE.test(u)) return `${u}?l=${LARGEUR_PHOTO_EMAIL}${hauteur ? "&c=1" : ""}`;
  return null;
};

// ——— Encart de dépôt et avis de fin de numéro (mêmes textes sur la page et dans l'e-mail) ———

/** Encart pointillé en bas de chaque numéro : première phrase en gras, puis le texte. */
export const ENCART_DEPOT_ACCROCHE = "L'Onde du Sud, c'est aussi toi.";
export const ENCART_DEPOT_TEXTE = "Depuis ton espace membre, partage un son, une news, une ressource ou un projet : l'équipe choisit ce qu'elle intègre aux prochains numéros, selon ses choix éditoriaux. Dépôts avant le 25 du mois.";

/** Avis anonyme, juste avant le pied fixe : deux liens identiques pour tout le monde, sans rien qui désigne la personne. */
export const AVIS_QUESTION = "Ce numéro t'a plu ?";
export const AVIS_CHOIX = [
  { valeur: "oui", libelle: "👍 Oui", court: "Oui" },
  { valeur: "bof", libelle: "👎 Bof", court: "Bof" },
] as const;
export type ValeurAvis = (typeof AVIS_CHOIX)[number]["valeur"];
export const ONDE_AVIS = "/onde/avis";
export const lienAvis = (numeroId: string, valeur: ValeurAvis) => `${ONDE_AVIS}?n=${numeroId}&v=${valeur}`;
export const AVIS_MERCI = "Ton avis nous aide à faire L'Onde.";
