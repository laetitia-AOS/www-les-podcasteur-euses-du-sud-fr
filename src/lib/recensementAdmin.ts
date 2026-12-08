// « On se compte » côté administration : lectures et actions réservées aux admins.
// Chaque fonction de la base vérifie le rôle elle-même ; ici, on ne fait que demander et mettre en forme.
import { lireSeuil } from "./recensementVitrine";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toCsv } from "@/lib/csv";
import { REGIONS, TOUTES, lienPartage, regionLabel, type Question } from "../../supabase/functions/_shared/recensement";

/** Sous ce nombre de réponses, un résultat détaillé ne se publie pas (la règle ne vaut pas pour le nombre de réponses par région). */
export const SEUIL_PUBLICATION = 5;
export const AVERTISSEMENT_SEUIL = "Moins de 5 réponses : ne pas publier";
export const sousSeuil = (n: number): boolean => n > 0 && n < SEUIL_PUBLICATION;

export type Compte = Record<string, number>;
export type Bilan = {
  total: number; regions: Compte; reseaux: Compte; jours: Compte;
  questions: Record<string, Compte>; repondants: Compte; reseaux_cites: Compte; commentaires: number;
};

const entier = (x: unknown): number => (typeof x === "number" && Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
const compte = (x: unknown): Compte => {
  const c: Compte = {};
  if (x && typeof x === "object" && !Array.isArray(x)) for (const [k, v] of Object.entries(x)) if (entier(v) > 0) c[k] = entier(v);
  return c;
};

/** Lecture prudente de la réponse du serveur : uniquement des nombres. */
export const lireBilan = (brut: unknown): Bilan => {
  const b = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  const questions: Record<string, Compte> = {};
  if (b.questions && typeof b.questions === "object") for (const [k, v] of Object.entries(b.questions as object)) questions[k] = compte(v);
  return {
    total: entier(b.total), regions: compte(b.regions), reseaux: compte(b.reseaux), jours: compte(b.jours),
    questions, repondants: compte(b.repondants), reseaux_cites: compte(b.reseaux_cites), commentaires: entier(b.commentaires),
  };
};

export type LigneChiffre = { v: string; l: string; n: number; part: number; alerte: boolean };
const part = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

/** Résultat d'une question : chaque choix, dans l'ordre du questionnaire, avec sa part parmi les personnes qui ont répondu à la question. */
export const lignesQuestion = (q: Question, b: Bilan): { repondants: number; lignes: LigneChiffre[] } => {
  const repondants = b.repondants[q.col] || 0;
  const c = b.questions[q.col] || {};
  return { repondants, lignes: q.choix.map((ch) => ({ v: ch.v, l: ch.l, n: c[ch.v] || 0, part: part(c[ch.v] || 0, repondants), alerte: sousSeuil(c[ch.v] || 0) })) };
};

/** Simple décompte (région, réseau relais, jour) : du plus grand au plus petit, sans avertissement. */
export const lignesCompte = (c: Compte, libelle: (k: string) => string, total: number): LigneChiffre[] =>
  Object.entries(c).map(([k, n]) => ({ v: k, l: libelle(k) || k, n, part: part(n, total), alerte: false }))
    .sort((a, b) => b.n - a.n || a.l.localeCompare(b.l, "fr"));

const JOUR = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const jourLisible = (iso: string): string => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? JOUR.format(new Date(`${iso.slice(0, 10)}T12:00:00Z`)) : iso);
/** Réponses par jour, dans l'ordre du calendrier. */
export const lignesJours = (b: Bilan): LigneChiffre[] =>
  Object.entries(b.jours).sort(([a], [z]) => a.localeCompare(z)).map(([k, n]) => ({ v: k, l: jourLisible(k), n, part: part(n, b.total), alerte: false }));

// ——— Réseaux ———
export type RoleReseau = "co_porteur" | "partenaire" | "signale";
export type StatutReseau = "en_attente" | "signale" | "partenaire" | "refuse";
export type ReseauAdmin = {
  id: string; nom: string; slug: string; portee: "regionale" | "nationale"; regions: string[]; ville: string | null; lien: string | null;
  contact_nom: string | null; contact_email: string | null; contact_telephone: string | null;
  relation: "anime" | "connait" | "admin"; role: RoleReseau; statut: StatutReseau; logo: string | null;
  charte_acceptee_le: string | null; created_at: string;
};
const COLONNES_RESEAU = "id, nom, slug, portee, regions, ville, lien, contact_nom, contact_email, contact_telephone, relation, role, statut, logo, charte_acceptee_le, created_at";

export const ROLES_RESEAU: Record<RoleReseau, string> = { co_porteur: "Co-porteur", partenaire: "Partenaire", signale: "Réseau signalé" };
export const STATUTS_RESEAU: Record<StatutReseau, string> = { en_attente: "En attente", signale: "Affiché", partenaire: "Affiché", refuse: "Refusé" };
const ORDRE_RESEAU = (r: ReseauAdmin) => (r.statut === "en_attente" ? 0 : r.statut === "refuse" ? 4 : r.role === "co_porteur" ? 1 : r.role === "partenaire" ? 2 : 3);
export const trierReseaux = (l: ReseauAdmin[]): ReseauAdmin[] => [...l].sort((a, b) => ORDRE_RESEAU(a) - ORDRE_RESEAU(b) || a.nom.localeCompare(b.nom, "fr"));
/** Un lien de diffusion (et son QR code) n'existe que pour les co-porteurs et les partenaires. */
export const aLienDiffusion = (r: Pick<ReseauAdmin, "role" | "statut">): boolean => r.statut === "partenaire" && r.role !== "signale";
export const lienDiffusion = (slug: string): string => lienPartage(slug);
export const nomReseauRelais = (slug: string, reseaux: Pick<ReseauAdmin, "slug" | "nom">[]): string =>
  slug === "direct" ? "Lien direct (sans réseau)" : reseaux.find((r) => r.slug === slug)?.nom || slug;

export const CLE_RESEAUX = ["admin-recensement", "reseaux"] as const;
export const useReseauxAdmin = () =>
  useQuery({
    queryKey: CLE_RESEAUX,
    queryFn: async (): Promise<ReseauAdmin[]> => {
      const { data, error } = await supabase.from("recensement_reseaux").select(COLONNES_RESEAU);
      if (error) throw error;
      return trierReseaux((data || []) as ReseauAdmin[]);
    },
  });

// ——— Fiches « Être visible » ———
export type StatutFiche = "en_attente" | "publie" | "refuse";
export type OrientationFiche = "pds" | "outremer" | "reseau" | "aucun";
export type FicheVisible = {
  id: string; nom: string; nom_podcast: string; lien_ecoute: string; region: string; email: string; telephone: string | null;
  statut: StatutFiche; orientation: OrientationFiche; reseau_oriente: string; created_at: string;
};
export const STATUTS_FICHE: Record<StatutFiche, string> = { en_attente: "En attente", publie: "Publiées", refuse: "Refusées" };

/** Valeur du choix d'orientation dans l'admin : « reseau:<identifiant> » pour un réseau partenaire. */
export const valeurOrientation = (f: Pick<FicheVisible, "orientation" | "reseau_oriente">): string =>
  f.orientation === "reseau" ? `reseau:${f.reseau_oriente}` : f.orientation;
export const lireOrientation = (v: string): { orientation: OrientationFiche; reseau: string } =>
  v.startsWith("reseau:") ? { orientation: "reseau", reseau: v.slice(7) }
  : v === "pds" || v === "outremer" ? { orientation: v, reseau: "" } : { orientation: "aucun", reseau: "" };
/** Choix proposés : les deux co-porteurs, chaque autre réseau partenaire régional, ou aucun. Un réseau national n'oriente jamais une fiche. */
export const choixOrientation = (reseaux: Pick<ReseauAdmin, "slug" | "nom" | "statut" | "portee">[]): { v: string; l: string }[] => [
  { v: "pds", l: "Les Podcasteur·euses du Sud" },
  { v: "outremer", l: "Les Podcasts des Outre-mer" },
  ...reseaux.filter((r) => r.statut === "partenaire" && r.portee !== "nationale" && r.slug !== "pds" && r.slug !== "outremer").map((r) => ({ v: `reseau:${r.slug}`, l: r.nom })),
  { v: "aucun", l: "Aucun réseau pour l'instant" },
];

export const CLE_FICHES = ["admin-recensement", "fiches"] as const;
export const useFichesVisibles = () =>
  useQuery({
    queryKey: CLE_FICHES,
    queryFn: async (): Promise<FicheVisible[]> => {
      const { data, error } = await supabase.from("recensement_visibles")
        .select("id, nom, nom_podcast, lien_ecoute, region, email, telephone, statut, orientation, reseau_oriente, created_at")
        .order("created_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return (data || []) as FicheVisible[];
    },
  });

// ——— Tableau de bord ———
export const useBilan = (region: string, reseau: string) =>
  useQuery({
    queryKey: ["admin-recensement", "bilan", region, reseau],
    queryFn: async (): Promise<Bilan> => {
      const { data, error } = await supabase.rpc("recensement_admin_bilan", { _region: region || null, _reseau: reseau || null });
      if (error) throw error;
      return lireBilan(data);
    },
  });

// ——— Réglages ———
export type EtatRecensement = { ouvert: boolean; message: string; seuil: number };
export const MESSAGE_FERME_DEFAUT = "Le questionnaire est fermé pour le moment. Merci à toutes les personnes qui ont répondu.";
export const lireEtat = (brut: unknown): EtatRecensement => {
  const b = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  return { ouvert: b.ouvert !== false, message: typeof b.message === "string" && b.message.trim() ? b.message : MESSAGE_FERME_DEFAUT, seuil: lireSeuil(b) };
};
export const CLE_ETAT = ["recensement", "etat"] as const;
/** Ouvert ou fermé : lu par le questionnaire public et par l'admin. En cas d'erreur de lecture, le questionnaire reste ouvert (le serveur refuse de toute façon s'il est fermé). */
export const useEtatRecensement = () =>
  useQuery({
    queryKey: CLE_ETAT,
    queryFn: async (): Promise<EtatRecensement> => {
      const { data, error } = await supabase.rpc("recensement_etat");
      if (error) throw error;
      return lireEtat(data);
    },
    staleTime: 60_000,
  });

// ——— Logos ———
export const TYPES_LOGO_RESEAU = "image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg";
export const LOGO_RESEAU_MAX = 2 * 1024 * 1024;
export const envoyerLogoReseau = async (reseau: string, file: File | null): Promise<{ ok: true } | { ok: false; erreur: string }> => {
  if (file && file.size > LOGO_RESEAU_MAX) return { ok: false, erreur: "Logo trop lourd : 2 Mo au maximum." };
  const body = new FormData();
  body.append("action", file ? "logo" : "retirer");
  body.append("reseau", reseau);
  if (file) body.append("file", file);
  const { error } = await supabase.functions.invoke("recensement-admin", { body });
  if (!error) return { ok: true };
  const corps = error instanceof FunctionsHttpError ? await error.context.json().catch(() => ({})) : {};
  return { ok: false, erreur: corps?.error || "Le logo n'a pas pu être envoyé. S'il s'agit d'un SVG, réexporte-le sans script ni lien externe, ou envoie un PNG." };
};

// ——— Exports ———
export type TypeExport = "reponses" | "visibles" | "emails";
export const TYPES_EXPORT: Record<TypeExport, string> = { reponses: "Réponses anonymes", visibles: "Fiches « Être visible »", emails: "E-mails « Recevoir les résultats »" };
export type LigneJournal = { id: string; admin_email: string | null; type: TypeExport; filtres: { regions?: string[]; reseau?: string }; lignes: number; created_at: string };

export const CLE_JOURNAL = ["admin-recensement", "journal"] as const;
export const useJournalExports = () =>
  useQuery({
    queryKey: CLE_JOURNAL,
    queryFn: async (): Promise<LigneJournal[]> => {
      const { data, error } = await supabase.from("recensement_exports").select("id, admin_email, type, filtres, lignes, created_at")
        .order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data || []) as LigneJournal[];
    },
  });

/** Territoire d'un export : une région seule, ou toutes les régions d'un réseau (« reseau:<identifiant> »). */
export const regionsDuTerritoire = (v: string, reseaux: Pick<ReseauAdmin, "slug" | "regions">[]): string[] =>
  !v ? [] : v.startsWith("reseau:") ? reseaux.find((r) => r.slug === v.slice(7))?.regions ?? [] : REGIONS.some((r) => r.v === v) ? [v] : [];

export const filtresLisibles = (f: LigneJournal["filtres"], reseaux: Pick<ReseauAdmin, "slug" | "nom">[]): string => {
  const morceaux = [
    f?.regions?.length ? f.regions.map((r) => regionLabel(r) || r).join(", ") : "",
    f?.reseau ? `relais : ${nomReseauRelais(f.reseau, reseaux)}` : "",
  ].filter(Boolean);
  return morceaux.join(" · ") || "Tout";
};

type Ligne = Record<string, unknown>;
const texte = (x: unknown) => (typeof x === "string" ? x : x == null ? "" : String(x));
const libelle = (q: Question, v: unknown) => q.choix.find((c) => c.v === v)?.l ?? texte(v);
const dateFr = (x: unknown) => { const t = texte(x); return /^\d{4}-\d{2}-\d{2}/.test(t) ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}` : t; };

/** Réponses anonymes : une ligne par réponse, les choix en toutes lettres, plusieurs choix séparés par « | ». */
export const csvReponses = (lignes: Ligne[], reseaux: Pick<ReseauAdmin, "slug" | "nom">[]): string => {
  const questions = TOUTES.filter((q) => q.col !== "region");
  const entete = ["Date", "Région", "Département", "Réseau relais", ...questions.map((q) => `${q.n} – ${q.titre}`), "Q23 – Lequel ?", "Commentaire"];
  return toCsv([entete, ...lignes.map((r) => [
    dateFr(r.created_at), regionLabel(texte(r.region)) || texte(r.region), texte(r.departement), nomReseauRelais(texte(r.reseau_relais) || "direct", reseaux),
    ...questions.map((q) => (Array.isArray(r[q.col]) ? (r[q.col] as unknown[]).map((v) => libelle(q, v)).join(" | ") : libelle(q, r[q.col]))),
    texte(r.reseau_nom), texte(r.commentaire),
  ])]);
};

const STATUT_FICHE_UN: Record<string, string> = { en_attente: "En attente", publie: "Publiée", refuse: "Refusée" };
export const csvVisibles = (lignes: Ligne[]): string =>
  toCsv([["Nom", "Podcast", "Lien d'écoute", "Région", "E-mail", "Téléphone", "Statut", "Date"],
    ...lignes.map((r) => [texte(r.nom), texte(r.nom_podcast), texte(r.lien_ecoute), regionLabel(texte(r.region)) || texte(r.region), texte(r.email), texte(r.telephone),
      STATUT_FICHE_UN[texte(r.statut)] || texte(r.statut), dateFr(r.created_at)])]);

export const csvEmails = (lignes: Ligne[]): string => toCsv([["E-mail", "Date"], ...lignes.map((r) => [texte(r.email), dateFr(r.created_at)])]);

export const nomFichierExport = (type: TypeExport, jour = new Date().toISOString().slice(0, 10)): string =>
  `recensement_${type === "reponses" ? "reponses" : type === "visibles" ? "fiches-visibles" : "emails-resultats"}_${jour}.csv`;

/** Demande l'export au serveur (qui l'inscrit au journal), puis renvoie le fichier tableur. */
export const exporter = async (
  type: TypeExport, regions: string[], reseau: string, reseaux: Pick<ReseauAdmin, "slug" | "nom">[],
): Promise<{ csv: string; lignes: number }> => {
  const { data, error } = await supabase.rpc("recensement_admin_export", { _type: type, _regions: regions.length ? regions : null, _reseau: reseau || null });
  if (error) throw error;
  const lignes = (Array.isArray(data) ? data : []) as Ligne[];
  return { csv: type === "reponses" ? csvReponses(lignes, reseaux) : type === "visibles" ? csvVisibles(lignes) : csvEmails(lignes), lignes: lignes.length };
};

export const telechargerCsv = (nom: string, csv: string) => {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url; a.download = nom; a.click();
  URL.revokeObjectURL(url);
};
