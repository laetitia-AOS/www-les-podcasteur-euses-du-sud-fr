// « On se compte » côté navigateur : envoi vers la fonction serveur et repères gardés dans le navigateur.
// Les questions, les choix et les règles de vérification sont partagés avec le serveur.
import { FunctionsHttpError } from "@supabase/supabase-js";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CHAMP_PIEGE } from "../../supabase/functions/_shared/recensement";
import { lireCompteurs } from "./recensementVitrine";

export * from "../../supabase/functions/_shared/recensement";
export * from "./recensementVitrine";

/** Le logo d'un réseau n'est affiché que s'il vient du site ou d'une adresse https. */
export const logoSur = (logo?: string | null) => (logo && (/^\/[^/]/.test(logo) || /^https:\/\//.test(logo)) ? logo : null);
export const lienSur = (lien?: string | null) => (lien && /^https?:\/\//i.test(lien) ? lien : null);

/** Adresse de contact du site, pour faire supprimer ses coordonnées. */
export const EMAIL_CONTACT = "podcastsdusud@gmail.com";

export type Orientation = { orientation: "pds" | "outremer" | "reseau" | "aucun"; reseau_nom: string | null; reseau_lien: string | null };
type Retour = { ok: true; orientation?: Orientation } | { ok: false; erreur: string };

/** Seul chemin d'écriture : la fonction serveur « recensement ». */
export const envoyerRecensement = async (
  action: "reponse" | "visible" | "resultats" | "reseau",
  donnees: Record<string, unknown>,
  options: { reseau?: string | null; piege?: string } = {},
): Promise<Retour> => {
  const { data, error } = await supabase.functions.invoke("recensement", {
    body: { action, donnees, reseau: options.reseau ?? "", [CHAMP_PIEGE]: options.piege ?? "" },
  });
  if (error) {
    const corps = error instanceof FunctionsHttpError ? await error.context.json().catch(() => ({})) : {};
    return { ok: false, erreur: corps?.error || "L'envoi n'a pas pu être enregistré. Vérifie ta connexion et réessaie." };
  }
  const o = ["pds", "outremer", "reseau", "aucun"].includes(data?.orientation) ? data.orientation : "aucun";
  return { ok: true, orientation: { orientation: o, reseau_nom: data?.reseau_nom ?? null, reseau_lien: data?.reseau_lien ?? null } };
};

const CLE_REPONDU = "recensement:repondu";
const CLE_BROUILLON = "recensement:brouillon";

/** Repère laissé après l'envoi : une seule réponse par personne. */
export const aDejaRepondu = (): boolean => {
  try { return localStorage.getItem(CLE_REPONDU) === "1"; } catch { return false; }
};
export const marquerRepondu = () => {
  try { localStorage.setItem(CLE_REPONDU, "1"); sessionStorage.removeItem(CLE_BROUILLON); } catch { /* stockage indisponible : sans effet */ }
};

export type Brouillon = Record<string, string | string[]>;
/** Réponses en cours : gardées le temps de l'onglet, pour revenir en arrière ou recharger sans rien perdre. */
export const lireBrouillon = (): Brouillon => {
  try {
    const b = JSON.parse(sessionStorage.getItem(CLE_BROUILLON) || "{}");
    return b && typeof b === "object" && !Array.isArray(b) ? b : {};
  } catch { return {}; }
};
export const garderBrouillon = (b: Brouillon) => {
  try { sessionStorage.setItem(CLE_BROUILLON, JSON.stringify(b)); } catch { /* stockage indisponible : sans effet */ }
};

/** Compteur en direct (total et par région) : relu chaque minute. Rien d'autre que des nombres ne sort de la base. */
export const useCompteurs = () =>
  useQuery({
    queryKey: ["recensement", "compteurs"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("recensement_compteurs");
      if (error) throw error;
      return lireCompteurs(data);
    },
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

export type PodcastRecense = { nom_podcast: string; lien_ecoute: string; region: string };
/** Fiches publiées : nom du podcast, lien d'écoute et région seulement. */
export const usePodcastsRecenses = () =>
  useQuery({
    queryKey: ["recensement", "visibles"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("recensement_visibles_publics");
      if (error) throw error;
      return (data || []) as PodcastRecense[];
    },
    staleTime: 60_000,
  });

export type ReseauPublic = { nom: string; regions: string[]; ville: string | null; lien: string | null; role: "co_porteur" | "partenaire" | "signale"; logo: string | null };
/** Réseaux signalés ou partenaires : jamais de contact. */
export const useReseaux = () =>
  useQuery({
    queryKey: ["recensement", "reseaux"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("recensement_reseaux_publics");
      if (error) throw error;
      return (data || []) as ReseauPublic[];
    },
    staleTime: 60_000,
  });
