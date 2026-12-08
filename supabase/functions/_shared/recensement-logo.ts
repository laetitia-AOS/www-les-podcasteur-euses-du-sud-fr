// « On se compte » : contrôle et nettoyage des logos de réseaux déposés depuis l'administration.
// Aucune dépendance au navigateur : lu par la fonction serveur et par les tests.
import { refusSvg } from "./kit-partenaires.ts";

export const BUCKET_LOGOS = "recensement-logos";
export const TAILLE_MAX_LOGO = 2 * 1024 * 1024;
export const TYPES_LOGO = "PNG, JPG ou SVG, 2 Mo au maximum";

/** Nom d'un logo rangé : identifiant du réseau, date du dépôt, extension. Rien d'autre n'est servi. */
export const RE_NOM_LOGO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-\d{10,16}\.(png|jpg|svg)$/;
export const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const mimeLogo = (nom: string): string => (nom.endsWith(".svg") ? "image/svg+xml" : nom.endsWith(".jpg") ? "image/jpeg" : "image/png");

/** Retire d'un SVG tout ce qui n'est pas du dessin : scripts, actions, commentaires, liens et ressources hors du fichier. */
export const nettoyerSvg = (texte: string): string =>
  texte
    .replace(/^\uFEFF/, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!DOCTYPE[^>[]*(\[[\s\S]*?\])?\s*>/gi, "")
    .replace(/<\?xml-stylesheet[\s\S]*?\?>/gi, "")
    .replace(/<(script|foreignObject|iframe|embed|object)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|foreignObject|iframe|embed|object)\b[^>]*>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s+(?:xlink:href|href|src)\s*=\s*(?:"(?!#)[^"]*"|'(?!#)[^']*'|(?!["'#])[^\s>]+)/gi, "")
    .trim();

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPG = [0xff, 0xd8, 0xff];

export type LogoVerifie = { ok: true; ext: "png" | "jpg" | "svg"; mime: string; octets: Uint8Array } | { ok: false; erreur: string };

/** Type réel lu dans le contenu (jamais dans le nom du fichier) ; un SVG est nettoyé, puis refusé s'il reste un élément à risque. */
export const verifierLogo = (octets: Uint8Array): LogoVerifie => {
  if (octets.length === 0) return { ok: false, erreur: "Aucun fichier reçu." };
  if (octets.length > TAILLE_MAX_LOGO) return { ok: false, erreur: "Logo trop lourd : 2 Mo au maximum." };
  if (PNG.every((b, i) => octets[i] === b)) return { ok: true, ext: "png", mime: "image/png", octets };
  if (JPG.every((b, i) => octets[i] === b)) return { ok: true, ext: "jpg", mime: "image/jpeg", octets };
  let texte: string;
  try { texte = new TextDecoder("utf-8", { fatal: true }).decode(octets); } catch { return { ok: false, erreur: "Logo au format PNG, JPG ou SVG." }; }
  if (!/<svg[\s>]/i.test(texte)) return { ok: false, erreur: "Logo au format PNG, JPG ou SVG." };
  const propre = nettoyerSvg(texte);
  const refus = refusSvg(propre);
  if (refus) return { ok: false, erreur: refus };
  return { ok: true, ext: "svg", mime: "image/svg+xml", octets: new TextEncoder().encode(propre) };
};
