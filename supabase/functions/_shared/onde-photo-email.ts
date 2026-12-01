// L'Onde du Sud : versions e-mail des photos (?l=1120 et ?l=1120&c=1), gardées dans le stockage une fois produites.
// Module sans dépendance : « onde-media » fournit la lecture, la réduction et l'écriture ; « onde-envoi » la préparation.
// Pourquoi : réduire une photo (décodage WebAssembly) prend beaucoup de ressources ; plusieurs demandes en même temps
// (Gmail charge toutes les photos d'un coup) faisaient échouer la fonction. Une version stockée est servie sans décodage.

import { LARGEUR_PHOTO_EMAIL } from "./onde-gabarit.ts";

/** Dossier des versions e-mail dans l'espace privé « onde » : jamais servi tel quel, seulement via « onde-media ». */
export const DOSSIER_EMAIL = "_email";
/** Photo d'origine servie en dernier recours (version réduite impossible) seulement sous ce poids. */
export const ORIGINALE_MAX = 1_000_000;
export const CACHE_STOCKEE = "public, max-age=86400";
export const CACHE_ORIGINALE = "public, max-age=300";
/** Durée maximale d'attente de son tour pour une réduction, avant de servir plutôt l'originale. */
export const ATTENTE_MAX = 8_000;

/** Chemin de la version e-mail d'un fichier : « _email/<objet>__l1120.jpg », « _c » pour la vignette carrée. */
export const cheminEmail = (objet: string, carre: boolean) => `${DOSSIER_EMAIL}/${objet}__l${LARGEUR_PHOTO_EMAIL}${carre ? "_c" : ""}.jpg`;
/** Les deux versions e-mail d'un fichier, à effacer avec lui. */
export const cheminsEmail = (objet: string) => [cheminEmail(objet, false), cheminEmail(objet, true)];

/** « stockee » : servie depuis le stockage ; « produite » : réduite puis stockée ; « non_stockee » : réduite mais pas gardée ; « originale » : repli. */
export type EtatPhoto = "stockee" | "produite" | "non_stockee" | "originale";
export type PhotoServie =
  | { etat: "stockee"; corps: ReadableStream<Uint8Array> | null; taille: string | null; type: "image/jpeg" }
  | { etat: "produite" | "non_stockee"; octets: Uint8Array; type: "image/jpeg" }
  | { etat: "originale"; octets: Uint8Array; type: string };

export type OutilsPhoto = {
  lireStockee(): Promise<{ corps: ReadableStream<Uint8Array> | null; taille: string | null } | null>;
  produire(): Promise<Uint8Array>;
  stocker(jpg: Uint8Array): Promise<boolean>;
  lireOriginale(): Promise<{ octets: Uint8Array; type: string } | null>;
  journal?(message: string, e?: unknown): void;
};

/** Une réduction à la fois dans une même instance ; demandes identiques simultanées partagées. */
export function fileReduction(attenteMax = ATTENTE_MAX) {
  let chaine: Promise<unknown> = Promise.resolve();
  const enCours = new Map<string, Promise<Uint8Array>>();
  return (cle: string, travail: () => Promise<Uint8Array>): Promise<Uint8Array> => {
    const deja = enCours.get(cle);
    if (deja) return deja;
    const depart = Date.now();
    const p = chaine.then(() => {
      if (Date.now() - depart > attenteMax) throw new Error("Attente trop longue");
      return travail();
    });
    chaine = p.catch(() => undefined);
    enCours.set(cle, p);
    p.then(() => enCours.delete(cle), () => enCours.delete(cle));
    return p;
  };
}

/**
 * Version e-mail d'une photo : la version stockée si elle existe (aucun décodage), sinon réduite puis stockée,
 * sinon la photo d'origine si elle pèse moins de 1 Mo. null : rien à servir.
 */
export async function photoEmail(o: OutilsPhoto): Promise<PhotoServie | null> {
  const stockee = await o.lireStockee().catch(() => null);
  if (stockee) return { etat: "stockee", type: "image/jpeg", ...stockee };
  try {
    const jpg = await o.produire();
    const ok = await o.stocker(jpg).catch((e) => { o.journal?.("version e-mail non stockée", e); return false; });
    return { etat: ok ? "produite" : "non_stockee", octets: jpg, type: "image/jpeg" };
  } catch (e) {
    o.journal?.("réduction impossible, repli sur l'originale", e);
    const originale = await o.lireOriginale().catch(() => null);
    if (originale && originale.octets.length < ORIGINALE_MAX) return { etat: "originale", ...originale };
    return null;
  }
}

// ——— Préparation avant un envoi (onde-envoi) ———

const RE_PHOTO = /https:\/\/[a-z0-9-]+\.supabase\.co\/functions\/v1\/onde-media\/[A-Za-z0-9_\/-]+\.(?:jpg|png|webp)\?l=\d+(?:&(?:amp;)?[a-z]=[A-Za-z0-9]+)*/g;

/** Adresses des versions e-mail présentes dans le HTML d'un e-mail (sans doublon, paramètre « v » retiré). */
export const photosDeLEmail = (html: string): string[] => {
  const urls = (html.match(RE_PHOTO) || []).map((u) => {
    const [base, requete] = u.replace(/&amp;/g, "&").split("?");
    const p = new URLSearchParams(requete);
    p.delete("v");
    return `${base}?${p.toString()}`;
  });
  return [...new Set(urls)];
};

export type BilanPreparation = { total: number; prets: number; manquantes: string[] };

/**
 * Prépare les photos UNE PAR UNE (jamais en même temps) : chaque demande à « onde-media » produit et stocke la version
 * qui manque. Une photo est prête seulement si la version est stockée (en-tête X-Onde-Photo « stockee » ou « produite »).
 */
export async function preparerPhotos(
  urls: string[],
  demander: (url: string) => Promise<EtatPhoto | null>,
  opts: { essais?: number; pause?: (ms: number) => Promise<void>; dureeMax?: number } = {},
): Promise<BilanPreparation> {
  const essais = opts.essais ?? 2;
  const pause = opts.pause ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const debut = Date.now();
  const manquantes: string[] = [];
  for (const u of urls) {
    let pret = false;
    for (let k = 0; k < essais && !pret; k++) {
      if (opts.dureeMax && Date.now() - debut > opts.dureeMax) break;
      if (k > 0) await pause(1500);
      const etat = await demander(u).catch(() => null);
      pret = etat === "stockee" || etat === "produite";
    }
    if (!pret) manquantes.push(u);
  }
  return { total: urls.length, prets: urls.length - manquantes.length, manquantes };
}

export const PHOTOS_PAS_PRETES = "Photos pas prêtes, réessaie dans une minute.";
