// Kit partenaires : les 9 emplacements de logos et le contrôle des fichiers déposés.
// Aucune dépendance : lu par la fonction serveur, par le site et par les tests.

export const BUCKET_KIT = "kit-partenaires";
export const TAILLE_MAX_KIT = 2 * 1024 * 1024;

export type FormatKit = "png" | "svg";
export type VersionKit = {
  readonly id: string;
  readonly titre: string;
  /** Fond de l'aperçu : clair pour les logos foncés, sombre pour les logos blancs, aucun pour le carré. */
  readonly fond: "clair" | "sombre" | "aucun";
  readonly formats: readonly FormatKit[];
  readonly alt: string;
};

export const VERSIONS_KIT: readonly VersionKit[] = [
  { id: "PDS_logo_bleu_couleur", titre: "Version principale — fonds clairs", fond: "clair", formats: ["png", "svg"], alt: "Logo des Podcasteur·euses du Sud en bleu et couleurs, version principale pour fonds clairs" },
  { id: "PDS_logo_blanc_couleur", titre: "Fonds sombres et photos", fond: "sombre", formats: ["png", "svg"], alt: "Logo des Podcasteur·euses du Sud en blanc et couleurs, pour fonds sombres et photos" },
  { id: "PDS_logo_noir", titre: "Monochrome noir", fond: "clair", formats: ["png", "svg"], alt: "Logo des Podcasteur·euses du Sud en noir, version monochrome" },
  { id: "PDS_logo_blanc", titre: "Monochrome blanc", fond: "sombre", formats: ["png", "svg"], alt: "Logo des Podcasteur·euses du Sud en blanc, version monochrome" },
  { id: "PDS_logo_carre_bleu", titre: "Avatar / réseaux sociaux", fond: "aucun", formats: ["png"], alt: "Logo carré bleu des Podcasteur·euses du Sud, pour avatar et réseaux sociaux" },
];

/** Les 9 noms de fichiers attendus, et eux seuls. */
export const FICHIERS_KIT: readonly string[] = VERSIONS_KIT.flatMap((v) => v.formats.map((f) => `${v.id}.${f}`));
export const NOM_ZIP_KIT = "PDS_kit_partenaires.zip";

export const mimeKit = (nom: string): string => (nom.endsWith(".svg") ? "image/svg+xml" : "image/png");

/** Un SVG sûr : ni script, ni gestionnaire d'événement, ni lien ou ressource hors du fichier. Renvoie le motif du refus. */
export const refusSvg = (texte: string): string | null => {
  const t = texte.replace(/^\uFEFF/, "");
  if (!/<svg[\s>]/i.test(t)) return "Ce fichier n'est pas un SVG.";
  if (/<script/i.test(t)) return "SVG refusé : il contient un script.";
  if (/[\s"'/]on[a-z]+\s*=/i.test(t)) return "SVG refusé : il contient une action (attribut « on…= »).";
  if (/javascript:|<!ENTITY|<\?xml-stylesheet|@import|<foreignObject|<iframe|<embed|<object/i.test(t)) return "SVG refusé : il contient un élément non autorisé.";
  // Liens et ressources : seulement des renvois internes au fichier (#identifiant)
  for (const m of t.matchAll(/(?:^|[\s"'])(?:xlink:href|href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    const v = (m[1] ?? m[2] ?? m[3] ?? "").trim();
    if (!v.startsWith("#")) return "SVG refusé : il contient un lien ou une image externe.";
  }
  for (const m of t.matchAll(/url\(\s*["']?([^)"']*)["']?\s*\)/gi)) {
    if (!m[1].trim().startsWith("#")) return "SVG refusé : il contient un lien ou une image externe.";
  }
  return null;
};

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Contrôle complet d'un dépôt : nom attendu, poids, type réel lu dans le contenu. */
export const verifierFichierKit = (nom: string, octets: Uint8Array): { ok: true; mime: string } | { ok: false; erreur: string } => {
  if (!FICHIERS_KIT.includes(nom)) return { ok: false, erreur: "Emplacement inconnu." };
  if (octets.length === 0) return { ok: false, erreur: "Aucun fichier reçu." };
  if (octets.length > TAILLE_MAX_KIT) return { ok: false, erreur: "Fichier trop lourd : 2 Mo au maximum." };
  if (nom.endsWith(".png")) {
    return PNG.every((b, i) => octets[i] === b) ? { ok: true, mime: "image/png" } : { ok: false, erreur: "Cet emplacement attend un fichier PNG." };
  }
  let texte: string;
  try { texte = new TextDecoder("utf-8", { fatal: true }).decode(octets); } catch { return { ok: false, erreur: "Cet emplacement attend un fichier SVG." }; }
  const refus = refusSvg(texte);
  return refus ? { ok: false, erreur: refus } : { ok: true, mime: "image/svg+xml" };
};
