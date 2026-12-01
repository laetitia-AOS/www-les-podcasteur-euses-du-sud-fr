// L'Onde du Sud : construction des e-mails (numéro du mois et confirmation d'inscription).
// Module sans dépendance : utilisé par les fonctions serveur (Deno) et par les tests du site (Vitest).
// Mise en page pour les messageries : tableaux, 600 px, styles en ligne, texte lisible sans images, version texte brut.
import { invitesEvenement, type FicheInvite, type InviteAffiche } from "./invites.ts";
import { lienHttps, numerosAffiches } from "./onde-numerotation.ts";
import { boutonVieAsso, estBoutonVieAsso, estRendezVousPds, estVieAsso, imageLegere, estPhotoOnde, villeEvenement, plageDatesOnde, minuitParis, positionImage, GALERIE_PAR_LIGNE, AVIS_CHOIX, AVIS_QUESTION, ENCART_DEPOT_ACCROCHE, ENCART_DEPOT_TEXTE, lienAvis } from "./onde-gabarit.ts";

export const SITE = "https://www.les-podcasteur-euses-du-sud.fr";
export const ONDE_EXPEDITEUR = "L'Onde du Sud <onde@les-podcasteur-euses-du-sud.fr>";
export const ONDE_REPONSE = "podcastsdusud@gmail.com";
/** Adresse de l'association qui reçoit la copie « [À transférer] » à chaque envoi réel. */
export const ONDE_COPIE = "podcastsdusud@gmail.com";
export const LIEN_INSCRIPTION = `${SITE}/onde#recevoir`;
export const PHRASE_ABONNE = "Tu reçois cette lettre parce que tu es membre ou inscrit·e à L'Onde du Sud";
export const PHRASE_STOP = "Tu ne veux plus la recevoir ? Réponds STOP à ce message.";
/** Lot 5 : lien « Déposer pour L'Onde » (espace membre pour un·e adhérent·e, page d'adhésion sinon). */
export const LIEN_DEPOSER = `${SITE}/onde/deposer`;
export const LIEN_ADHERER = `${SITE}/adherer`;

/** Pied fixe de chaque numéro (mêmes textes sur le site : src/lib/ondePied.ts, vérifié par un test). */
export const PIED_ABONNEMENT = "Recevoir L'Onde chaque mois";
export const PIED_ADHERER = "Adhérer";
export const PIED_DON = "Soutenir L'Onde par un don";
export const TITRE_ADHESION_OUVRE = "Ce que l'adhésion t'ouvre";
export const ADHESION_OUVRE: readonly string[] = [
  "Ta fiche visible dans l'annuaire et ton podcast dans « Écouter »",
  "Tes épisodes dans le lecteur du site",
  "Les messages des autres membres et « Je cherche / J'apporte »",
  "Proposer des événements à l'agenda",
  "Déposer tes sons pour L'Onde du Sud",
  "Partager des ressources avec le réseau dans L'Onde du Sud (sans autopromotion commerciale)",
];
/** Lien de don accepté : adresse complète en https (même règle que la base). */
export const lienDonValide = (l?: string | null): l is string =>
  !!l && l.length <= 500 && /^https:\/\/[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:[0-9]{1,5})?([/?#][^\s<>"'`\\]*)?$/i.test(l);

/** « Ce mois-ci, 3 dépôts. » (même phrase sur le site : src/lib/ondeDepots.ts) */
export const phraseDepots = (n: number) =>
  n <= 0 ? "Ce mois-ci, pas encore de dépôt." : `Ce mois-ci, ${n} dépôt${n > 1 ? "s" : ""}.`;
// Charte du site : bleu, orange, encre, fond, filets, blanc (« dehors » : marge autour de la lettre).
const C = { bleu: "#1530B8", orange: "#F28C28", encre: "#0F0F12", fond: "#F3F2EE", filet: "#C9C7BF", blanc: "#FFFFFF", gris: "#55555C", grisClair: "#B9B8B2", dehors: "#E3E1DA" };
const POLICE = "Archivo, Arial, Helvetica, sans-serif";
/** Titres : Arial Black en repli. */
const TITRE = "Archivo, 'Arial Black', Arial, sans-serif";
const MONO = "'IBM Plex Mono', 'Courier New', Courier, monospace";
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

// ——— Types (mêmes champs que les numéros enregistrés en base) ———

export type Chiffre = { valeur: string; libelle: string };
export type BlocEmail = {
  id: string;
  type: string;
  rubrique?: string;
  resume?: string;
  titre?: string;
  texte?: string;
  images?: { url: string; alt?: string }[];
  url?: string;
  podcast?: string;
  createur?: string;
  libelle?: string;
  lien?: string;
  chiffres?: Chiffre[];
  evenements?: string[];
  podcast_id?: string;
  /** Bloc « dépôt » d'un·e membre (lot 5). */
  depot_id?: string;
  photo?: { url: string; alt?: string };
  /** « Ce qui bouge » : source et question (la question reste sur la page). */
  source_nom?: string;
  source_lien?: string;
  question?: string;
  /** Bloc « À l'écoute » : « Pour aller plus loin ». */
  plus_loin_texte?: string;
  plus_loin_lien?: string;
  /** « Photo ou galerie » : légende du bloc (crédits photo). */
  legende?: string;
  /** Bloc « texte » : image facultative à côté du texte (fichier du numéro), texte alternatif, crédit, position. */
  image?: string;
  image_alt?: string;
  image_credit?: string;
  image_position?: string;
  /** « Podcasts du réseau » : fiches de l'annuaire, texte court et lien « Réécouter ». */
  podcasts?: PodcastReseauEmail[];
};
export type PodcastReseauEmail = { podcast_id: string; texte?: string; lien?: string };
export type NumeroEmail = {
  id: string;
  numero: number;
  mois: string;
  titre: string;
  chapeau: string;
  slug: string;
  couverture_url: string | null;
  couverture_alt: string | null;
  audio_url: string | null;
  audio_duree?: number | null;
  blocs: BlocEmail[];
  /** Dernière modification : sert à dater les adresses des photos (voir versionImages). */
  updated_at?: string | null;
};
/** podcasts_invites : champ « Podcasts invités » de l'agenda, affiché sous « Ce qu'on écoutera ensemble ». */
export type EvenementEmail = {
  id: string; titre: string; sous_titre?: string | null; date_debut: string; date_fin?: string | null; lieu?: string | null; adresse?: string | null; slug?: string | null; podcasts_invites?: unknown;
  /** Qui organise (carte « Je m'inscris » pour les rendez-vous de l'association) et si l'inscription est ouverte. */
  origine?: string | null; propose_par_nom?: string | null; organisateur_exterieur?: boolean | null; inscription_activee?: boolean | null;
};
export type PodcastEmail = { id: string; slug?: string | null; nom_podcast?: string | null; prenom?: string | null; nom?: string | null; type_profil?: string | null; city_name?: string | null; vignette_url?: string | null };
export type MembreEmail = PodcastEmail & { photo_url?: string | null };
export type ContexteEmail = {
  evenements: EvenementEmail[];
  podcasts: PodcastEmail[];
  /** Nouveaux membres par identifiant de bloc. */
  membres: Record<string, MembreEmail[]>;
  /** « Déposé par » (« Partagé par » pour une ressource) : nom et adresse de la fiche (relative, fiche visible seulement), par identifiant de dépôt. */
  deposants?: Record<string, { nom: string; href?: string | null; ressource?: boolean }>;
  /** Nombre de dépôts reçus ce mois-ci, pour l'encart du bas. */
  depotsCeMois?: number;
  /** Lien du bouton « Soutenir L'Onde par un don » (réglage de l'admin) ; vide : pas de bouton. */
  lienDon?: string | null;
  /** Fiches visibles de l'annuaire, pour relier les podcasts invités à leur fiche. */
  fiches?: FicheInvite[];
  /** Aperçu d'un brouillon : adresses temporaires (déjà réduites) des photos du numéro, par adresse d'origine. */
  images?: Record<string, string>;
  /** Rempli par emailNumero : version ajoutée aux adresses des photos du numéro. */
  versionImages?: string;
};
/** abonne / test : lien de désinscription personnel ; copie : lien d'inscription et « Réponds STOP ». */
export type ModeEmail = { type: "abonne" | "test"; lienDesinscription: string } | { type: "copie" };
export type EmailConstruit = { objet: string; html: string; texte: string };

// ——— Petits outils ———

export const esc = (s: string | null | undefined) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Texte mis en forme (**gras**, *italique*, [lien](url)) ramené à du texte simple. */
export const texteSimple = (t: string | null | undefined) =>
  String(t ?? "")
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, "$1")
    .replace(/\*\*([^*\n]+?)\*\*/g, "$1")
    .replace(/\*([^*\n]+?)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

/** Coupe proprement à « max » caractères, entre deux mots, avec « … ». */
export const couper = (t: string, max = 220) => {
  const s = t.trim();
  if (s.length <= max) return s;
  const c = s.slice(0, max);
  const i = c.lastIndexOf(" ");
  return `${(i > max * 0.6 ? c.slice(0, i) : c).replace(/[\s,;:.–—-]+$/, "")}…`;
};

const PARTICULES = new Set(["de", "du", "des", "et", "d", "van", "von", "da", "di"]);
/** Même règle que formatName du site : majuscule à chaque mot, petites particules au milieu. */
export const formatNom = (s?: string | null) =>
  !s ? "" : s.trim().replace(/\s+/g, " ").toLocaleLowerCase("fr-FR").replace(/(^|[\s\-'’])(\p{L}+)/gu, (_m, sep: string, mot: string, offset: number) =>
    offset > 0 && sep === " " && PARTICULES.has(mot) ? sep + mot
    : offset > 0 && /['’]/.test(sep) && mot.length === 1 ? sep + mot
    : sep + mot.charAt(0).toLocaleUpperCase("fr-FR") + mot.slice(1));
const nomComplet = (p: { prenom?: string | null; nom?: string | null }) => [formatNom(p.prenom), formatNom(p.nom)].filter(Boolean).join(" ");
const titreFiche = (p: PodcastEmail) => {
  const t = (p.nom_podcast || "").trim();
  return t && !/^[—–\-.\s]+$/.test(t) ? t : nomComplet(p) || "Sans titre";
};
const ficheHref = (p: PodcastEmail) => {
  const id = p.slug || p.id;
  if (p.type_profil === "studio") return `/studios/${id}`;
  if (p.type_profil === "structure_eco") return `/structures/${id}`;
  if (p.type_profil === "podcasteur" && (p.nom_podcast || "").trim() && !/^[—–\-.\s]+$/.test(p.nom_podcast || "")) return `/ecouter/${id}`;
  return `/annuaire/${id}`;
};

const moisAnnee = (mois: string) => {
  const r = /^(\d{4})-(\d{2})/.exec(mois || "");
  return r ? `${MOIS[Number(r[2]) - 1]} ${r[1]}` : "";
};
export const etiquette = (i: number) => String(i + 1).padStart(2, "0");
/** Même règle que cleanCity du site : ville sans arrondissement. */
const villePropre = (v?: string | null) => (v || "").replace(/\s+\d+(er?|e)?\s+Arrondissement$/i, "").replace(/\s+\d+$/, "").trim();

/** Lien du site avec la provenance « L'Onde du Sud », pour le rapport de la semaine. */
export const lienSite = (href: string, numero: number) => {
  const abs = href.startsWith("/") ? `${SITE}${href}` : href;
  if (!abs.startsWith(SITE)) return abs;
  const [base, ancre] = abs.split("#");
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}utm_source=onde-du-sud&utm_medium=email&utm_campaign=n${numero}${ancre ? `#${ancre}` : ""}`;
};
const lienSur = (h?: string | null) => !!h && (/^https?:\/\/[^\s<>"]+$/i.test(h) || /^\/(?!\/)[^\s<>"]*$/.test(h));

/** « sam. 12 déc. · 18h30 », heure de Paris. */
export const dateCourte = (iso: string, fin?: string | null) => {
  const plage = plageDatesOnde(iso, fin);
  if (plage) return plage;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const jour = d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Paris" });
  const heure = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).replace(":", "h");
  return minuitParis(iso) ? jour : `${jour} · ${heure}`;
};

/** « MERCREDI 9 DÉCEMBRE · 18H30 », heure de Paris (bandeau des cartes d'événement). */
export const dateCarte = (iso: string, fin?: string | null) => {
  const plage = plageDatesOnde(iso, fin);
  if (plage) return plage;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const jour = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
  const heure = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).replace(":", "h");
  return minuitParis(iso) ? jour : `${jour} · ${heure}`;
};

/** « Écouter ce numéro (12 min) » ; sans version audio : « Lire ce numéro ». */
export const libelleEcoute = (n: Pick<NumeroEmail, "audio_url" | "audio_duree">) => {
  if (!n.audio_url) return "Lire ce numéro";
  if (!n.audio_duree || n.audio_duree < 1) return "Écouter ce numéro";
  return `Écouter ce numéro (${Math.max(1, Math.round(n.audio_duree / 60))} min)`;
};

export const objetNumero = (n: Pick<NumeroEmail, "titre" | "numero">) => `${n.titre.trim()} — L'Onde du Sud n°${n.numero}`;

/** Résumé d'un bloc pour l'e-mail : le champ « Résumé pour l'e-mail », sinon le début du texte du bloc. */
export const resumeBloc = (b: BlocEmail, podcasts: PodcastEmail[] = []): string => {
  const propre = texteSimple(b.resume);
  if (propre) return couper(propre, 300);
  switch (b.type) {
    case "texte":
    case "trimestre":
    case "podcast":
    case "depot":
    case "ce_qui_bouge":
    case "evenements":
    case "podcasts_reseau":
      return couper(texteSimple(b.texte));
    case "audio": {
      const t = (b.titre || "").trim();
      return t ? `Un extrait à écouter : « ${t} »${b.podcast ? `, ${b.podcast.trim()}` : ""}.` : "Un extrait à écouter sur le site.";
    }
    case "images": {
      const n = (b.images || []).length;
      const alt = texteSimple(b.images?.[0]?.alt);
      return alt ? couper(alt) : n > 1 ? `${n} photos à voir sur le site.` : "Une photo à voir sur le site.";
    }
    default:
      return "";
  }
};

// ——— Morceaux de mise en page ———

/** Bouton des e-mails courts (confirmation, retour au déposant) et du pied fixe. */
const bouton = (href: string, libelle: string, fond: string, texte: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td bgcolor="${fond}" style="background:${fond};border:2px solid ${C.encre};">
<a href="${esc(href)}" style="display:inline-block;padding:13px 22px;font-family:${POLICE};font-size:16px;font-weight:700;line-height:20px;color:${texte};text-decoration:none;">${esc(libelle)}</a>
</td></tr></table>`;

/** Bouton plein, sans bordure (gabarit magazine) ; « large » : sur toute la largeur. */
const boutonPlein = (href: string, libelle: string, fond: string, texte: string, large = false) =>
  `<table role="presentation" ${large ? 'width="100%" ' : ""}cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td bgcolor="${fond}" ${large ? 'align="center" ' : ""}style="background:${fond};">
<a href="${esc(href)}" style="display:block;padding:${large ? "16px" : "12px 20px"};font-family:${POLICE};font-size:${large ? 16 : 15}px;font-weight:800;line-height:20px;color:${texte};text-decoration:none;">${esc(libelle)}</a>
</td></tr></table>`;

const espace = (h: number) => `<div style="height:${h}px;line-height:${h}px;font-size:${h}px;">&nbsp;</div>`;

/** Titres : Archivo très gras, condensé, en capitales ; Arial Black en repli (les messageries ne chargent pas toujours les polices web). */
const condense = (largeur = 72) =>
  `font-family:${TITRE};font-weight:900;font-stretch:${largeur}%;font-variation-settings:'wdth' ${largeur};text-transform:uppercase;`;

/** Étiquette du bloc : « 02 — Ce qui bouge » ; « À l'écoute » ne porte pas de numéro. */
const etiquetteHtml = (numero: string | null, rubrique: string, couleur = C.bleu) =>
  `<p style="margin:0;font-family:${MONO};font-size:11px;line-height:16px;letter-spacing:0.5px;text-transform:uppercase;color:${couleur};font-weight:600;">${[numero, esc(rubrique)].filter(Boolean).join(" — ")}</p>`;

const titreHtml = (t: string, taille = 24) =>
  t ? `<h2 style="margin:6px 0 0 0;${condense(78)}font-size:${taille}px;line-height:${taille + 2}px;color:${C.encre};">${esc(t)}</h2>` : "";

const paragraphe = (t: string) =>
  t ? `<p style="margin:8px 0 0 0;font-family:${POLICE};font-size:15px;line-height:23px;color:${C.encre};">${esc(t)}</p>` : "";

const lienFleche = (href: string, libelle: string) =>
  `<p style="margin:10px 0 0 0;font-family:${POLICE};font-size:15px;line-height:22px;"><a href="${esc(href)}" style="color:${C.encre};font-weight:700;text-decoration:underline;">${esc(libelle)}&nbsp;&rarr;</a></p>`;

const legendeHtml = (t: string) =>
  t ? `<p style="margin:6px 0 0 0;font-family:${MONO};font-size:10px;line-height:15px;color:${C.gris};">${esc(t)}</p>` : "";

/** Version réduite d'une image (jamais l'originale) : adresse préparée par le serveur pour un brouillon, sinon le stockage. */
const img = (ctx: ContexteEmail, url: string | null | undefined, largeur: number, hauteur?: number): string | null => {
  if (url && ctx.images?.[url]) return ctx.images[url];
  const legere = imageLegere(url, largeur, hauteur);
  return legere && ctx.versionImages && estPhotoOnde(url) ? `${legere}${legere.includes("?") ? "&" : "?"}v=${ctx.versionImages}` : legere;
};

/**
 * Version des photos d'un numéro, tirée de sa dernière modification : chaque version du numéro produit des adresses neuves,
 * pour qu'une messagerie (Gmail garde les images, erreurs comprises) ne ressorte pas une ancienne réponse. « onde-media » l'ignore.
 */
export const versionImages = (n: Pick<NumeroEmail, "updated_at">): string => {
  const t = n.updated_at ? Date.parse(n.updated_at) : NaN;
  return Number.isFinite(t) ? Math.floor(t / 1000).toString(36) : "";
};

/**
 * Image à côté du texte : deux colonnes (image de 220 px, texte dans l'autre). L'image est toujours la première cellule,
 * la table se lit de droite à gauche pour la placer à droite : sur téléphone, les cellules s'empilent, image au-dessus.
 */
const texteImage = (src: string, alt: string, credit: string, href: string, gauche: boolean, contenu: string) =>
  `${espace(12)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${gauche ? "ltr" : "rtl"}" style="border-collapse:collapse;"><tr>
<td class="pile" dir="ltr" width="220" valign="top" style="width:220px;"><a href="${esc(href)}"><img class="pleine" src="${esc(src)}" width="220" alt="${esc(alt)}" style="display:block;width:100%;max-width:220px;height:auto;box-sizing:border-box;border:2px solid ${C.encre};"></a>${legendeHtml(credit)}</td>
<td class="pile pile-texte" dir="ltr" valign="top" style="padding-${gauche ? "left" : "right"}:18px;">${contenu}</td>
</tr></table>`;

/** Galerie de 2 photos ou plus : vignettes carrées de 176 px, trois par ligne, chacune ouvre le bloc sur le site. */
const rangeeVignettes = (cases: { src: string; alt: string }[], href: string) => {
  const lignes: { src: string; alt: string }[][] = [];
  for (let i = 0; i < cases.length; i += GALERIE_PAR_LIGNE) lignes.push(cases.slice(i, i + GALERIE_PAR_LIGNE));
  const marge = ["0 6px 8px 0", "0 3px 8px 3px", "0 0 8px 6px"];
  return `${espace(12)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${lignes
    .map((l) => `<tr>${l
      .map((c, k) => `<td width="33%" valign="top" style="width:33.33%;padding:${marge[k]};"><a href="${esc(href)}"><img src="${esc(c.src)}" width="176" height="176" alt="${esc(c.alt)}" style="display:block;width:100%;max-width:176px;height:auto;box-sizing:border-box;border:2px solid ${C.encre};"></a></td>`)
      .join("")}${"<td width=\"33%\"></td>".repeat(GALERIE_PAR_LIGNE - l.length)}</tr>`)
    .join("")}</table>`;
};

/** Pastille de couleur à la place d'une image absente (lisible sans images). */
const pastille = (cote: number, contenu: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="${cote}" height="${cote}" align="center" valign="middle" bgcolor="${C.bleu}" style="width:${cote}px;height:${cote}px;background:${C.bleu};font-family:${MONO};font-size:${Math.round(cote * 0.3)}px;font-weight:700;color:${C.blanc};">${contenu}</td></tr></table>`;

/** Chiffres en grand, deux par ligne, dans une grille encadrée de noir. */
const chiffresHtml = (cs: Chiffre[]) => {
  const ok = cs.filter((c) => c.valeur?.trim() && c.libelle?.trim());
  if (!ok.length) return "";
  const lignes: Chiffre[][] = [];
  for (let i = 0; i < ok.length; i += 2) lignes.push(ok.slice(i, i + 2));
  const cellule = (c?: Chiffre) => c
    ? `<td width="50%" valign="top" style="padding:14px 16px;border:1px solid ${C.encre};"><p style="margin:0;${condense(70)}font-size:40px;line-height:40px;color:${C.bleu};">${esc(c.valeur.trim())}</p><p style="margin:4px 0 0 0;font-family:${POLICE};font-size:13px;line-height:18px;font-weight:600;color:${C.encre};">${esc(c.libelle.trim())}</p></td>`
    : `<td width="50%" style="border:1px solid ${C.encre};">&nbsp;</td>`;
  return `${espace(14)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.blanc}" style="border-collapse:collapse;border:2px solid ${C.encre};background:${C.blanc};">${lignes
    .map((l) => `<tr>${cellule(l[0])}${cellule(l[1])}</tr>`).join("")}</table>`;
};
const chiffresTexte = (cs: Chiffre[]) => cs.filter((c) => c.valeur?.trim() && c.libelle?.trim()).map((c) => `${c.valeur.trim()} ${c.libelle.trim()}`).join(" · ");

const initiales = (m: MembreEmail) => (formatNom(m.prenom).charAt(0) + formatNom(m.nom).charAt(0)).toUpperCase() || "·";

/** Nouveaux membres : trois par ligne, photo de 72 px (ou initiales), nom qui ouvre la fiche, podcast. */
const vignettesHtml = (ms: MembreEmail[], numero: number, ctx: ContexteEmail) => {
  const lignes: MembreEmail[][] = [];
  for (let i = 0; i < ms.length; i += 3) lignes.push(ms.slice(i, i + 3));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-top:10px;">${lignes
    .map((l) => `<tr>${l
      .map((m) => {
        const nom = nomComplet(m) || titreFiche(m);
        const href = lienSite(ficheHref(m), numero);
        const profil = (m.photo_url || "").trim();
        const photo = img(ctx, profil || m.vignette_url, 72, 72);
        const alt = profil ? nom : `Pochette de ${titreFiche(m)}`;
        const visuel = photo
          ? `<img src="${esc(photo)}" width="72" height="72" alt="${esc(alt)}" style="display:block;width:72px;height:72px;border:2px solid ${C.encre};">`
          : pastille(72, esc(initiales(m)));
        const podcast = (m.nom_podcast || "").trim() && !/^[—–\-.\s]+$/.test(m.nom_podcast || "") ? `<br><span style="font-weight:400;color:${C.gris};">${esc(m.nom_podcast!.trim())}</span>` : "";
        return `<td width="33%" valign="top" style="padding:8px 8px 8px 0;"><a href="${esc(href)}" style="text-decoration:none;color:${C.encre};">${visuel}</a>
<p style="margin:6px 0 0 0;font-family:${POLICE};font-size:14px;line-height:18px;font-weight:700;"><a href="${esc(href)}" style="color:${C.encre};text-decoration:underline;">${esc(nom)}</a>${podcast}</p></td>`;
      })
      .join("")}${"<td width=\"33%\"></td>".repeat(3 - l.length)}</tr>`)
    .join("")}</table>`;
};

/** Titre de la liste des podcasts invités sous un événement (même titre sur le site). */
export const TITRE_INVITES = "Ce qu'on écoutera ensemble";

const lienInvite = (p: InviteAffiche, numero: number) =>
  p.fiche ? lienSite(ficheHref({ ...p.fiche, nom_podcast: p.fiche.nom_podcast ?? null }), numero) : p.lienEcoute;

/** Podcasts invités : pochettes de 40 px, trois par ligne. */
const invitesHtml = (ps: InviteAffiche[], numero: number, ctx: ContexteEmail) => {
  if (!ps.length) return "";
  const lignes: InviteAffiche[][] = [];
  for (let i = 0; i < ps.length; i += 3) lignes.push(ps.slice(i, i + 3));
  return `<p style="margin:0 0 6px 0;font-family:${MONO};font-size:11px;line-height:14px;letter-spacing:0.5px;text-transform:uppercase;color:${C.gris};font-weight:600;">${esc(TITRE_INVITES)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${lignes
    .map((l) => `<tr>${l
      .map((p) => {
        const nom = p.podcast || formatNom(p.createur);
        const href = lienInvite(p, numero);
        const pochette = img(ctx, p.vignette, 40, 40);
        const visuel = pochette
          ? `<img src="${esc(pochette)}" width="40" height="40" alt="${esc(p.podcast ? `Pochette de ${p.podcast}` : nom)}" style="display:block;width:40px;height:40px;border:1px solid ${C.encre};">`
          : pastille(40, String(p.rang));
        const titre = href ? `<a href="${esc(href)}" style="color:${C.encre};text-decoration:underline;">${esc(nom)}</a>` : esc(nom);
        const qui = p.podcast && p.createur ? `<br><span style="font-weight:400;color:${C.gris};">${esc(formatNom(p.createur))}</span>` : "";
        return `<td width="33%" valign="top" style="padding:4px 6px 4px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="top" width="40" style="width:40px;">${visuel}</td>
<td valign="top" style="padding-left:8px;font-family:${POLICE};font-size:13px;line-height:17px;font-weight:700;color:${C.encre};"><span style="font-family:${MONO};color:${C.bleu};">${p.rang}.</span> ${titre}${qui}</td>
</tr></table></td>`;
      })
      .join("")}${"<td width=\"33%\"></td>".repeat(3 - l.length)}</tr>`)
    .join("")}</table>`;
};

/** Version texte brut : une ligne. */
export const invitesTexte = (ps: InviteAffiche[], numero: number) =>
  ps.length
    ? `  ${TITRE_INVITES} : ${ps.map((p) => {
      const nom = p.podcast || formatNom(p.createur);
      const href = lienInvite(p, numero);
      return `${p.rang}. ${nom}${p.podcast && p.createur ? ` (${formatNom(p.createur)})` : ""}${href ? ` ${href}` : ""}`;
    }).join(" · ")}`
    : "";

/** Même règle que readableTitle du site : l'ancien « apéro-écoute » se lit « atelier d'écoute ». */
const titreEvenement = (t: string) =>
  (t || "").trim()
    .replace(/ap[ée]ros\s*[-/]?\s*[ée]coutes?/giu, (m) => (/^A/.test(m) ? "Ateliers d'écoute" : "ateliers d'écoute"))
    .replace(/ap[ée]ro\s*[-/]?\s*[ée]coute/giu, (m) => (/^A/.test(m) ? "Atelier d'écoute" : "atelier d'écoute"));

const lienEvenement = (e: EvenementEmail, numero: number) => lienSite(e.slug ? `/agenda/${e.slug}` : "/agenda", numero);

/** Événement de l'association : carte à bandeau noir (date, ville ou titre en grand, lieu), invités, bouton bleu « Je m'inscris ». */
const carteEvenement = (e: EvenementEmail, numero: number, ctx: ContexteEmail) => {
  const href = lienEvenement(e, numero);
  const titre = titreEvenement(e.titre);
  const ville = villeEvenement(e);
  const sous = [ville ? titre : "", (e.lieu || "").trim()].filter(Boolean).join(" · ");
  const invites = invitesHtml(invitesEvenement(e.podcasts_invites, ctx.fiches || []), numero, ctx);
  const format = !invites ? (e.sous_titre || "").trim() : "";
  const bande = invites || (format ? `<p style="margin:0 0 6px 0;font-family:${MONO};font-size:11px;line-height:14px;text-transform:uppercase;color:${C.gris};font-weight:600;">LE FORMAT DE LA SOIRÉE</p>${paragraphe(format)}` : "");
  const action = e.inscription_activee === false ? "Voir l'événement" : ville ? `Je m'inscris à ${ville}` : "Je m'inscris";
  return `${espace(14)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;border:2px solid ${C.encre};">
<tr><td bgcolor="${C.encre}" style="background:${C.encre};padding:14px 16px;">
<p style="margin:0;font-family:${MONO};font-size:11px;line-height:16px;letter-spacing:0.5px;text-transform:uppercase;color:${C.orange};font-weight:600;">${esc(dateCarte(e.date_debut, e.date_fin))}</p>
<p style="margin:4px 0 0 0;${condense(70)}font-size:30px;line-height:31px;color:${C.fond};"><a href="${esc(href)}" style="color:${C.fond};text-decoration:none;">${esc(ville || titre)}</a></p>
${sous ? `<p style="margin:6px 0 0 0;font-family:${MONO};font-size:11px;line-height:16px;color:${C.grisClair};">${esc(sous)}</p>` : ""}
</td></tr>
${bande ? `<tr><td bgcolor="${C.blanc}" style="background:${C.blanc};padding:12px 16px;">${bande}</td></tr>` : ""}
<tr><td bgcolor="${C.bleu}" style="background:${C.bleu};"><a href="${esc(href)}" style="display:block;padding:12px 16px;font-family:${POLICE};font-size:15px;line-height:20px;font-weight:800;color:${C.blanc};text-decoration:none;">${esc(action)}&nbsp;&rarr;</a></td></tr>
</table>`;
};

/** Autres événements : liste (date en mono bleu, titre en gras, lieu). */
const listeEvenements = (evs: EvenementEmail[], numero: number, ctx: ContexteEmail) =>
  `${espace(8)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${evs
    .map((e) => {
      const invites = invitesHtml(invitesEvenement(e.podcasts_invites, ctx.fiches || []), numero, ctx);
      return `<tr><td style="padding:8px 0;border-top:1px solid ${C.filet};font-family:${POLICE};font-size:15px;line-height:22px;color:${C.encre};">
<span style="font-family:${MONO};font-size:12px;color:${C.bleu};font-weight:600;">${esc(dateCourte(e.date_debut, e.date_fin))}</span><br>
<a href="${esc(lienEvenement(e, numero))}" style="color:${C.encre};font-weight:700;text-decoration:underline;">${esc(titreEvenement(e.titre))}</a>${e.lieu ? `<span style="color:${C.gris};"> — ${esc(e.lieu)}</span>` : ""}${invites ? `${espace(8)}${invites}` : ""}</td></tr>`;
    })
    .join("")}</table>`;

// ——— E-mail d'un numéro ———

/** « panneau » : bloc « Vie de l'asso », sur fond orange. */
type Rendu = { html: string; texte: string; panneau?: boolean } | null;

/** Nom affiché « Prénom Nom » d'un·e déposant·e (même règle que formatName du site). */
export const nomDeposant = (p: { prenom?: string | null; nom?: string | null }) => nomComplet(p);

const rendreBloc = (b: BlocEmail, i: number, n: NumeroEmail, ctx: ContexteEmail, numero: string | null = etiquette(i)): Rendu => {
  // Le bouton qui suit « Vie de l'asso » est rangé dans le panneau orange du bloc précédent
  if (estBoutonVieAsso(n.blocs, i)) return null;
  const rubrique = (b.rubrique || "").trim();
  const panneau = estVieAsso(rubrique);
  const resume = resumeBloc(b, ctx.podcasts);
  const ancre = lienSite(`/onde/${n.slug}#b${etiquette(i)}`, n.numero);
  const tete = etiquetteHtml(numero, rubrique, panneau ? C.encre : C.bleu);
  const teteTexte = [numero, rubrique.toUpperCase()].filter(Boolean).join(" — ");
  const titre = (b.titre || "").trim();
  const avecTitre = ["texte", "trimestre", "depot", "ce_qui_bouge", "evenements", "podcasts_reseau"].includes(b.type);
  const corps: string[] = [];
  const texte: string[] = [teteTexte];
  if (titre && avecTitre) { corps.push(titreHtml(titre, panneau ? 22 : 24)); texte.push(titre); }
  // « Lire la suite → » : quand la page en dit plus que le résumé
  const suite = () => {
    corps.push(lienFleche(ancre, "Lire la suite"));
    texte.push(`Lire la suite : ${ancre}`);
  };
  const aSuite = !!texteSimple(b.resume) || texteSimple(b.texte).length > 220;

  if (b.type === "evenements") {
    const evs = (b.evenements || []).map((id) => ctx.evenements.find((e) => e.id === id)).filter((e): e is EvenementEmail => !!e)
      .sort((a, z) => a.date_debut.localeCompare(z.date_debut));
    if (!evs.length) return null;
    if (resume) { corps.push(paragraphe(resume)); texte.push(resume); }
    const pds = evs.filter(estRendezVousPds);
    const autres = evs.filter((e) => !estRendezVousPds(e));
    pds.forEach((e) => corps.push(carteEvenement(e, n.numero, ctx)));
    if (autres.length) corps.push(listeEvenements(autres, n.numero, ctx));
    evs.forEach((e) => {
      const inv = invitesTexte(invitesEvenement(e.podcasts_invites, ctx.fiches || []), n.numero);
      const format = !inv && estRendezVousPds(e) ? (e.sous_titre || "").trim() : "";
      texte.push(`- ${dateCourte(e.date_debut, e.date_fin)} : ${titreEvenement(e.titre)}${e.lieu ? ` — ${e.lieu}` : ""}\n  ${lienEvenement(e, n.numero)}${inv ? `\n${inv}` : format ? `\n  LE FORMAT DE LA SOIRÉE : ${format}` : ""}`);
    });
  } else if (b.type === "nouveaux_membres") {
    const ms = ctx.membres[b.id] || [];
    if (!ms.length) return null;
    if (resume) { corps.push(paragraphe(resume)); texte.push(resume); }
    corps.push(vignettesHtml(ms, n.numero, ctx));
    texte.push(ms.map((m) => `- ${nomComplet(m) || titreFiche(m)}${(m.nom_podcast || "").trim() && !/^[—–\-.\s]+$/.test(m.nom_podcast || "") ? ` (${m.nom_podcast!.trim()})` : ""} — ${lienSite(ficheHref(m), n.numero)}`).join("\n"));
  } else if (b.type === "chiffres" || b.type === "trimestre") {
    if (resume) { corps.push(paragraphe(resume)); texte.push(resume); }
    const ch = chiffresHtml(b.chiffres || []);
    if (!ch && !resume) return null;
    corps.push(ch);
    texte.push(chiffresTexte(b.chiffres || []));
    if (b.type === "trimestre" && aSuite) suite();
  } else if (b.type === "podcast") {
    // « À l'écoute » : pochette de 120 px à gauche ; nom, créateur·ice, résumé et « Écouter → » à droite
    const p = ctx.podcasts.find((x) => x.id === b.podcast_id);
    const droite: string[] = [tete];
    let pochette = "";
    if (p) {
      const href = lienSite(ficheHref(p), n.numero);
      const nom = titreFiche(p);
      const qui = nomComplet(p);
      const complet = qui && qui !== nom ? `${nom}, de ${qui}` : nom;
      const src = img(ctx, p.vignette_url, 120, 120);
      pochette = src
        ? `<a href="${esc(href)}"><img src="${esc(src)}" width="120" height="120" alt="${esc(`Pochette de ${nom}`)}" style="display:block;width:120px;height:120px;border:2px solid ${C.encre};"></a>`
        : "";
      droite.push(`<p style="margin:6px 0 0 0;font-family:${POLICE};font-size:20px;line-height:24px;font-weight:800;color:${C.encre};">${esc(complet)}</p>`);
      texte.push(complet);
      if (resume) { droite.push(paragraphe(resume)); texte.push(resume); }
      droite.push(lienFleche(href, `Écouter ${nom}`));
      texte.push(`Écouter ${nom} : ${href}`);
    } else if (resume) { droite.push(paragraphe(resume)); texte.push(resume); }
    else return null;
    const plusLoin = (b.plus_loin_texte || "").trim();
    if (lienHttps((b.plus_loin_lien || "").trim())) {
      const href = b.plus_loin_lien!.trim();
      const libelle = plusLoin || href.replace(/^https:\/\//, "");
      droite.push(`<p style="margin:10px 0 0 0;font-family:${POLICE};font-size:14px;line-height:21px;color:${C.encre};"><strong>Pour aller plus loin :</strong> <a href="${esc(href)}" style="color:${C.encre};text-decoration:underline;">${esc(libelle)}&nbsp;&rarr;</a></p>`);
      texte.push(`Pour aller plus loin : ${libelle} — ${href}`);
    } else if (plusLoin) {
      droite.push(`<p style="margin:10px 0 0 0;font-family:${POLICE};font-size:14px;line-height:21px;color:${C.encre};"><strong>Pour aller plus loin :</strong> ${esc(plusLoin)}</p>`);
      texte.push(`Pour aller plus loin : ${plusLoin}`);
    }
    return {
      html: pochette
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td width="124" valign="top" style="width:124px;">${pochette}</td>
<td valign="top" style="padding-left:18px;">${droite.join("")}</td></tr></table>`
        : droite.join(""),
      texte: texte.filter(Boolean).join("\n"),
    };
  } else if (b.type === "podcasts_reseau") {
    // « Podcasts du réseau » : une ligne par fiche visible (pochette de 56 px, nom, créateur·ice · ville, texte court, « Réécouter → »)
    const lignes = (b.podcasts || [])
      .map((x) => ({ x, p: ctx.podcasts.find((p) => p.id === x.podcast_id) }))
      .filter((l): l is { x: PodcastReseauEmail; p: PodcastEmail } => !!l.p);
    if (!lignes.length) return null;
    if (resume) { corps.push(paragraphe(resume)); texte.push(resume); }
    corps.push(`${espace(6)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${lignes.map(({ x, p }) => {
      const href = lienSite(ficheHref(p), n.numero);
      const nom = titreFiche(p);
      const qui = [nomComplet(p) !== nom ? nomComplet(p) : "", villePropre(p.city_name)].filter(Boolean).join(" · ");
      const src = img(ctx, p.vignette_url, 56, 56);
      const court = texteSimple(x.texte);
      const lien = lienHttps((x.lien || "").trim()) ? x.lien!.trim() : null;
      texte.push(`- ${nom}${qui ? ` (${qui})` : ""}${court ? ` : ${court}` : ""}\n  ${lien ? `Réécouter : ${lien}` : href}`);
      return `<tr>
<td width="56" valign="top" style="width:56px;padding:8px 0;">${src ? `<img src="${esc(src)}" width="56" height="56" alt="${esc(`Pochette de ${nom}`)}" style="display:block;width:56px;height:56px;border:1px solid ${C.encre};">` : pastille(56, esc(nom.charAt(0).toUpperCase()))}</td>
<td valign="top" style="padding:8px 0 8px 14px;font-family:${POLICE};font-size:14px;line-height:20px;color:${C.encre};">
<a href="${esc(href)}" style="color:${C.encre};font-size:15px;font-weight:700;text-decoration:underline;">${esc(nom)}</a>${qui ? `<br><span style="font-size:13px;color:${C.gris};">${esc(qui)}</span>` : ""}${court ? `<br>${esc(court)}` : ""}${lien ? `<br><a href="${esc(lien)}" style="color:${C.encre};font-weight:700;text-decoration:underline;">Réécouter&nbsp;&rarr;</a>` : ""}
</td></tr>`;
    }).join("")}</table>`);
  } else if (b.type === "images") {
    // Une photo : en pleine largeur, la légende du bloc, « Voir la photo sur le site → ».
    // Deux photos ou plus : toutes en vignettes carrées, trois par ligne, la légende sous la rangée.
    const images = (b.images || []).filter((x) => x.url);
    if (!images.length) return null;
    const propre = texteSimple(b.resume);
    if (propre) corps.push(paragraphe(couper(propre, 300)));
    const legende = texteSimple(b.legende);
    if (images.length >= 2) {
      const cases = images
        .map((x) => ({ src: img(ctx, x.url, 176, 176), alt: texteSimple(x.alt) }))
        .filter((c): c is { src: string; alt: string } => !!c.src);
      if (cases.length) corps.push(rangeeVignettes(cases, ancre));
      else if (!propre) corps.push(paragraphe(resume));
      corps.push(legendeHtml(legende));
      texte.push(resume);
      if (legende) texte.push(legende);
      texte.push(`Voir les photos sur le site : ${ancre}`);
      const rangee = corps.filter(Boolean).join("");
      return rangee ? { html: `${tete}${rangee}`, texte: texte.filter(Boolean).join("\n"), panneau } : null;
    }
    const src = img(ctx, images[0].url, 560);
    const alt = texteSimple(images[0].alt);
    if (src) corps.push(`${espace(12)}<a href="${esc(ancre)}"><img src="${esc(src)}" width="544" alt="${esc(alt)}" style="display:block;width:100%;max-width:544px;height:auto;border:0;"></a>`);
    else if (!propre) corps.push(paragraphe(resume));
    corps.push(legendeHtml(legende));
    texte.push(resume);
    if (legende) texte.push(legende);
    const voir = "Voir la photo sur le site";
    corps.push(lienFleche(ancre, voir));
    texte.push(`${voir} : ${ancre}`);
  } else if (b.type === "ce_qui_bouge") {
    // Libellé, titre, résumé et « Lire la suite → » vers le bloc sur la page du numéro (la question reste sur la page)
    if (resume) { corps.push(paragraphe(resume)); texte.push(resume); }
    suite();
  } else if (b.type === "depot") {
    if (resume) { corps.push(paragraphe(resume)); texte.push(resume); }
    const qui = b.depot_id ? ctx.deposants?.[b.depot_id] : undefined;
    // Une ressource partagée : son lien, en clair, sous le résumé
    if (qui?.ressource && lienSur(b.lien)) {
      const href = lienSite(b.lien!.trim(), n.numero);
      corps.push(`<p style="margin:10px 0 0 0;font-family:${POLICE};font-size:15px;line-height:22px;"><a href="${esc(href)}" style="color:${C.encre};font-weight:700;text-decoration:underline;">Voir la ressource</a></p>`);
      texte.push(`Voir la ressource : ${href}`);
    } else if (aSuite || b.url) suite();
    if (qui?.nom) {
      const verbe = qui.ressource ? "Partagé par" : "Déposé par";
      const href = qui.href ? lienSite(qui.href, n.numero) : null;
      corps.push(`<p style="margin:8px 0 0 0;font-family:${POLICE};font-size:14px;line-height:21px;color:${C.gris};">${verbe} ${href
        ? `<a href="${esc(href)}" style="color:${C.encre};font-weight:700;text-decoration:underline;">${esc(qui.nom)}</a>`
        : `<strong style="color:${C.encre};">${esc(qui.nom)}</strong>`}</p>`);
      texte.push(`${verbe} ${qui.nom}${href ? ` — ${href}` : ""}`);
    }
  } else if (b.type === "bouton") {
    if (resume) { corps.push(paragraphe(resume)); texte.push(resume); }
    if (b.libelle?.trim() && lienSur(b.lien)) {
      const href = lienSite(b.lien!.trim(), n.numero);
      corps.push(`${espace(12)}${boutonPlein(href, b.libelle.trim(), C.encre, C.fond)}`);
      texte.push(`${b.libelle.trim()} : ${href}`);
    }
  } else if (b.type === "audio") {
    if (!resume) return null;
    corps.push(paragraphe(resume));
    texte.push(resume);
    corps.push(lienFleche(ancre, "Écouter l'extrait"));
    texte.push(`Écouter l'extrait : ${ancre}`);
  } else {
    // Bloc « texte » : image facultative à côté du résumé (version réduite ; rien de plus dans la version texte)
    const src = b.type === "texte" ? img(ctx, b.image, 220) : null;
    if (!resume && !src) return null;
    if (src) {
      const colonne: string[] = [];
      if (resume) { colonne.push(paragraphe(resume)); texte.push(resume); }
      if (aSuite) { colonne.push(lienFleche(ancre, "Lire la suite")); texte.push(`Lire la suite : ${ancre}`); }
      corps.push(texteImage(src, texteSimple(b.image_alt), texteSimple(b.image_credit), ancre, positionImage(b.image_position) === "gauche", colonne.join("")));
    } else {
      corps.push(paragraphe(resume));
      texte.push(resume);
      if (aSuite) suite();
    }
  }
  // Panneau « Vie de l'asso » : le bouton du bloc suivant y est rangé, en noir
  if (panneau) {
    const suivant = n.blocs[boutonVieAsso(n.blocs, i)];
    if (suivant?.libelle?.trim() && lienSur(suivant.lien)) {
      const href = lienSite(suivant.lien!.trim(), n.numero);
      corps.push(`${espace(14)}${boutonPlein(href, suivant.libelle.trim(), C.encre, C.fond)}`);
      texte.push(`${suivant.libelle.trim()} : ${href}`);
    }
  }
  const contenu = corps.filter(Boolean).join("");
  if (!contenu) return null;
  return { html: `${tete}${contenu}`, texte: texte.filter(Boolean).join("\n"), panneau };
};

/** Un bloc dans le gabarit : filet sous chaque rubrique, panneau orange pour « Vie de l'asso ». */
const cadreBloc = (r: NonNullable<Rendu>) =>
  r.panneau
    ? `<tr><td class="marge" style="padding:24px 28px 0 28px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.orange}" style="border-collapse:collapse;background:${C.orange};"><tr><td style="padding:22px;">${r.html}</td></tr></table></td></tr>`
    : `<tr><td class="marge" style="padding:0 28px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr><td style="padding:24px 0;border-bottom:1px solid ${C.filet};">${r.html}</td></tr></table></td></tr>`;

export const emailNumero = (n: NumeroEmail, contexte: ContexteEmail, mode: ModeEmail): EmailConstruit => {
  const ctx: ContexteEmail = { ...contexte, versionImages: versionImages(n) };
  const base = objetNumero(n);
  const objet = mode.type === "copie" ? `[À transférer] ${base}` : mode.type === "test" ? `[Test] ${base}` : base;
  const page = lienSite(`/onde/${n.slug}`, n.numero);
  const ecoute = libelleEcoute(n);
  const quand = `n°${n.numero} · ${moisAnnee(n.mois)}`;
  const numeros = numerosAffiches(n.blocs);
  const blocs = n.blocs.map((b, i) => rendreBloc(b, i, n, ctx, numeros[i])).filter((r): r is NonNullable<Rendu> => !!r);
  const encart = `${ENCART_DEPOT_ACCROCHE} ${ENCART_DEPOT_TEXTE}`;
  // Avis anonyme : mêmes liens pour tous les destinataires
  const avis = AVIS_CHOIX.map((c) => ({ ...c, href: lienSite(lienAvis(n.id, c.valeur), n.numero) }));
  const avisHtml = `<tr><td class="marge" style="padding:24px 28px 0 28px;">
<p style="margin:0 0 12px 0;font-family:${POLICE};font-size:17px;line-height:24px;font-weight:800;color:${C.encre};">${esc(AVIS_QUESTION)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>${avis
    .map((c, k) => `<td style="padding-right:${k < avis.length - 1 ? 10 : 0}px;">${bouton(c.href, c.libelle, C.blanc, C.encre)}</td>`).join("")}</tr></table>
</td></tr>`;
  const avisTexte = `${AVIS_QUESTION} ${avis.map((c) => `${c.court} : ${c.href}`).join(" · ")}`;
  const don = lienDonValide(ctx.lienDon?.trim()) ? ctx.lienDon!.trim() : null;
  const boutonsPied: [string, string, string, string][] = [
    [lienSite(LIEN_INSCRIPTION, n.numero), PIED_ABONNEMENT, C.blanc, C.encre],
    [lienSite(LIEN_ADHERER, n.numero), PIED_ADHERER, C.bleu, C.blanc],
    ...(don ? [[don, PIED_DON, C.orange, C.encre] as [string, string, string, string]] : []),
  ];
  const piedNumeroHtml = `<tr><td class="marge" style="padding:24px 28px 28px 28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.blanc}" style="border-collapse:collapse;border:2px solid ${C.encre};background:${C.blanc};">
<tr><td style="padding:18px 20px;font-family:${POLICE};font-size:15px;line-height:22px;color:${C.encre};">
<p style="margin:0 0 10px 0;${condense(78)}font-size:20px;line-height:22px;">${esc(TITRE_ADHESION_OUVRE)}</p>
${ADHESION_OUVRE.map((t) => `<p style="margin:0 0 6px 0;"><span style="color:${C.orange};">&#9632;</span>&nbsp; ${esc(t)}</p>`).join("\n")}
</td></tr>
<tr><td style="padding:16px 20px 18px 20px;border-top:2px solid ${C.encre};">
${boutonsPied.map(([h, l, f, t]) => bouton(h, l, f, t)).join(espace(10))}
</td></tr></table>
</td></tr>`;
  const piedNumeroTexte = [
    TITRE_ADHESION_OUVRE,
    ...ADHESION_OUVRE.map((t) => `- ${t}`),
    "",
    ...boutonsPied.map(([h, l]) => `${l} : ${h}`),
  ].join("\n");

  const piedHtml = mode.type === "copie"
    ? `<p style="margin:0 0 10px 0;"><a href="${esc(lienSite(LIEN_INSCRIPTION, n.numero))}" style="color:${C.bleu};font-weight:700;text-decoration:underline;">Recevoir L'Onde du Sud chaque mois</a></p>
<p style="margin:0;">${esc(PHRASE_STOP)}</p>`
    : `<p style="margin:0 0 10px 0;">${esc(PHRASE_ABONNE)}.</p>
<p style="margin:0;"><a href="${esc(mode.lienDesinscription)}" style="color:${C.encre};text-decoration:underline;">Se désinscrire</a></p>`;
  const piedTexte = mode.type === "copie"
    ? `Recevoir L'Onde du Sud chaque mois : ${lienSite(LIEN_INSCRIPTION, n.numero)}\n${PHRASE_STOP}`
    : `${PHRASE_ABONNE}.\nSe désinscrire : ${mode.lienDesinscription}`;

  // Photo de couverture : version réduite, avec sa légende (le texte alternatif) dessous
  const srcCouverture = img(ctx, n.couverture_url, 600);
  const altCouverture = (n.couverture_alt || "").trim();
  const couverture = srcCouverture
    ? `<tr><td style="padding:0;"><a href="${esc(page)}"><img src="${esc(srcCouverture)}" width="600" alt="${esc(altCouverture || n.titre)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></a></td></tr>${altCouverture
      ? `<tr><td class="marge" style="padding:0 28px;">${legendeHtml(altCouverture)}</td></tr>` : ""}`
    : "";
  const signature = `L'ONDE DU SUD · N°${n.numero} · ${moisAnnee(n.mois).toUpperCase()}`;

  const html = `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(objet)}</title>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=IBM+Plex+Mono:wght@400;600&display=swap" rel="stylesheet">
<style>
  body { margin:0; padding:0; }
  a { color:${C.bleu}; }
  @media (max-width:620px) {
    .dehors { padding:0 !important; }
    .cadre { width:100% !important; }
    .marge { padding-left:18px !important; padding-right:18px !important; }
    .grand { font-size:40px !important; line-height:38px !important; }
    .pile { display:block !important; width:100% !important; }
    .pile-texte { padding:12px 0 0 0 !important; }
    .pleine { max-width:100% !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${C.dehors};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.dehors};">${esc(n.chapeau)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.dehors}" style="background:${C.dehors};border-collapse:collapse;">
<tr><td class="dehors" align="center" style="padding:24px 10px;">
<table role="presentation" class="cadre" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.fond}" style="width:600px;max-width:600px;background:${C.fond};border-collapse:collapse;">
<tr><td class="marge" style="padding:10px 28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td style="font-family:${MONO};font-size:11px;line-height:16px;color:${C.gris};">${esc(`La lettre ${quand}`)}</td>
<td align="right" style="font-family:${MONO};font-size:11px;line-height:16px;"><a href="${esc(page)}" style="color:${C.gris};text-decoration:underline;">Lire sur le site</a></td>
</tr></table>
</td></tr>
<tr><td class="marge" bgcolor="${C.encre}" style="background:${C.encre};padding:28px 28px 32px 28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td valign="middle" style="font-family:${MONO};font-size:11px;line-height:17px;letter-spacing:0.5px;color:${C.fond};">LES PODCASTEUR·EUSES DU SUD<br><span style="color:${C.orange};">${esc(signature)}</span></td>
<td valign="middle" align="right" width="68" style="width:68px;"><a href="${esc(lienSite("/", n.numero))}"><img src="${SITE}/logo-pds-email.png" width="64" height="64" alt="Logo des Podcasteur·euses du Sud" style="display:block;width:64px;height:64px;border:2px solid ${C.fond};"></a></td>
</tr></table>
${espace(24)}
<h1 class="grand" style="margin:0;${condense(70)}font-size:52px;line-height:48px;color:${C.fond};">${esc(n.titre)}</h1>
<p style="margin:16px 0 0 0;font-family:${POLICE};font-size:16px;line-height:24px;color:${C.fond};">${esc(n.chapeau)}</p>
</td></tr>
${couverture}
<tr><td class="marge" style="padding:24px 28px 0 28px;">
${boutonPlein(page, "Lire le numéro sur le site", C.orange, C.encre)}
${n.audio_url ? lienFleche(page, ecoute) : ""}
</td></tr>
${blocs.map(cadreBloc).join("\n")}
<tr><td class="marge" style="padding:24px 28px 0 28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
<td style="padding:18px;border:2px dashed ${C.bleu};font-family:${POLICE};font-size:15px;line-height:23px;color:${C.encre};">
<p style="margin:0;"><strong>${esc(ENCART_DEPOT_ACCROCHE)}</strong> ${esc(ENCART_DEPOT_TEXTE)}</p>
${lienFleche(lienSite(LIEN_DEPOSER, n.numero), "Déposer pour L'Onde")}
</td></tr></table>
</td></tr>
<tr><td class="marge" style="padding:24px 28px 0 28px;">
${boutonPlein(page, "Lire le numéro complet", C.encre, C.fond, true)}
</td></tr>
${avisHtml}
${piedNumeroHtml}
<tr><td class="marge" style="padding:20px 28px;border-top:1px solid ${C.filet};font-family:${MONO};font-size:11px;line-height:17px;color:${C.gris};">
${piedHtml}
<p style="margin:12px 0 0 0;">Les Podcasteur·euses du Sud · <a href="${esc(lienSite("/", n.numero))}" style="color:${C.gris};text-decoration:underline;">les-podcasteur-euses-du-sud.fr</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const texte = [
    "LES PODCASTEUR·EUSES DU SUD",
    signature,
    "",
    n.titre.toUpperCase(),
    "",
    n.chapeau,
    "",
    `Lire le numéro sur le site : ${page}`,
    ...(n.audio_url ? [`${ecoute} : ${page}`] : []),
    ...blocs.flatMap((b) => ["", b.texte]),
    "",
    encart,
    `Déposer pour L'Onde : ${lienSite(LIEN_DEPOSER, n.numero)}`,
    "",
    `Lire le numéro complet : ${page}`,
    "",
    avisTexte,
    "",
    piedNumeroTexte,
    "",
    "—",
    piedTexte,
    "Les Podcasteur·euses du Sud — " + SITE,
  ].join("\n");

  return { objet, html, texte };
};

// ——— E-mail de confirmation d'inscription ———

// Formulaire public : le prénom saisi n'est jamais recopié (personne ne peut faire écrire un texte à sa guise à une autre adresse).
export const emailConfirmation = (lien: string): EmailConstruit => {
  const bonjour = "Bonjour,";
  const objet = "Confirme ton inscription à L'Onde du Sud";
  const l1 = "Tu as demandé à recevoir L'Onde du Sud, la lettre mensuelle des Podcasteur·euses du Sud. Merci !";
  const l2 = "Un clic sur le bouton ci-dessous et c'est fait : le prochain numéro arrivera dans ta boîte mail.";
  const l3 = "Tu n'as rien demandé ? Ignore simplement ce message, tu ne recevras rien.";
  const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(objet)}</title></head>
<body style="margin:0;padding:0;background:${C.fond};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.fond}" style="background:${C.fond};"><tr><td align="center" style="padding:24px 10px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.blanc}" style="width:600px;max-width:100%;background:${C.blanc};border:2px solid ${C.encre};">
<tr><td style="padding:20px 32px;border-bottom:2px solid ${C.encre};"><p style="margin:0;font-family:${POLICE};font-size:24px;line-height:28px;font-weight:800;color:${C.encre};">L'Onde du Sud<span style="color:${C.orange};">.</span></p></td></tr>
<tr><td style="padding:26px 32px 32px 32px;font-family:${POLICE};font-size:17px;line-height:26px;color:${C.encre};">
<p style="margin:0 0 14px 0;">${esc(bonjour)}</p>
<p style="margin:0 0 14px 0;">${esc(l1)}</p>
<p style="margin:0 0 22px 0;">${esc(l2)}</p>
${bouton(lien, "Je confirme mon inscription", C.bleu, C.blanc)}
<p style="margin:22px 0 0 0;font-size:14px;line-height:20px;color:${C.gris};">Le bouton ne marche pas ? Copie ce lien dans ton navigateur :<br><a href="${esc(lien)}" style="color:${C.bleu};word-break:break-all;">${esc(lien)}</a></p>
<p style="margin:16px 0 0 0;font-size:14px;line-height:20px;color:${C.gris};">${esc(l3)}</p>
</td></tr>
<tr><td bgcolor="${C.fond}" style="padding:16px 32px;background:${C.fond};border-top:2px solid ${C.encre};font-family:${POLICE};font-size:13px;line-height:19px;color:${C.gris};">Les Podcasteur·euses du Sud · <a href="${SITE}" style="color:${C.gris};">les-podcasteur-euses-du-sud.fr</a></td></tr>
</table></td></tr></table></body></html>`;
  const texte = [bonjour, "", l1, l2, "", `Je confirme mon inscription : ${lien}`, "", l3, "", "Les Podcasteur·euses du Sud — " + SITE].join("\n");
  return { objet, html, texte };
};

// ——— Retour au déposant (lot 5) ———

/** « Ton son », « Ta recommandation »… selon ce qui a été déposé. */
const NOM_DEPOT: Record<string, string> = { son: "Ton son", coulisses: "Ton son", projet: "Ton son", ecoute: "Ta recommandation", appel: "Ton annonce", ressource: "Ta ressource" };

/** E-mail court au « tu » quand le numéro qui reprend un dépôt « Retenu » part par e-mail. */
export const emailDeposant = (n: Pick<NumeroEmail, "numero" | "mois" | "slug">, d: { titre: string; type: string }): EmailConstruit => {
  const quoi = NOM_DEPOT[d.type] || "Ton son";
  const mois = moisAnnee(n.mois);
  const titre = texteSimple(d.titre);
  const objet = `${quoi} « ${titre} » est dans L'Onde du Sud de ${mois}`;
  const page = lienSite(`/onde/${n.slug}`, n.numero);
  const l1 = `${quoi} « ${titre} » est dans le numéro de ${mois} de L'Onde du Sud, avec ton nom et un lien vers ta page.`;
  const l2 = d.type === "ressource"
    ? "Merci de l'avoir partagée : c'est avec ce que déposent les membres que la lettre se fabrique."
    : "Merci de l'avoir déposé : c'est avec les sons des membres que la lettre se fabrique.";
  const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(objet)}</title></head>
<body style="margin:0;padding:0;background:${C.fond};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.fond}" style="background:${C.fond};"><tr><td align="center" style="padding:24px 10px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.blanc}" style="width:600px;max-width:100%;background:${C.blanc};border:2px solid ${C.encre};">
<tr><td style="padding:20px 32px;border-bottom:2px solid ${C.encre};"><p style="margin:0;font-family:${POLICE};font-size:24px;line-height:28px;font-weight:800;color:${C.encre};">L'Onde du Sud<span style="color:${C.orange};">.</span></p></td></tr>
<tr><td style="padding:26px 32px 32px 32px;font-family:${POLICE};font-size:17px;line-height:26px;color:${C.encre};">
<p style="margin:0 0 14px 0;">Bonjour,</p>
<p style="margin:0 0 14px 0;">${esc(l1)}</p>
<p style="margin:0 0 22px 0;">${esc(l2)}</p>
${bouton(page, "Lire le numéro", C.bleu, C.blanc)}
</td></tr>
<tr><td bgcolor="${C.fond}" style="padding:16px 32px;background:${C.fond};border-top:2px solid ${C.encre};font-family:${POLICE};font-size:13px;line-height:19px;color:${C.gris};">Les Podcasteur·euses du Sud · <a href="${SITE}" style="color:${C.gris};">les-podcasteur-euses-du-sud.fr</a></td></tr>
</table></td></tr></table></body></html>`;
  const texte = ["Bonjour,", "", l1, l2, "", `Lire le numéro : ${page}`, "", "Les Podcasteur·euses du Sud — " + SITE].join("\n");
  return { objet, html, texte };
};
