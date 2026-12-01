// L'Onde du Sud : données des blocs automatiques (agenda, annuaire, nouveaux membres).
// Rien n'est recopié dans le numéro : les blocs relisent l'agenda et l'annuaire à chaque affichage.
// Les nouveaux membres sont calculés par la base, qui ne renvoie que nom, photo, podcast, ville et adresse de fiche.
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { aVenirFilter, isOrganizedByPds, sansOrganisateur, type HomeEvent } from "@/components/home/useHomeData";
import { aUnPodcast, formatName } from "@/lib/pds";
import { LIMITES_ONDE } from "@/lib/onde";

export const EVENEMENT_COLONNES =
  "id, titre, sous_titre, date_debut, date_fin, lieu, adresse, type, slug, lien_externe, inscription_activee, origine, format, propose_par_nom, organisateur_exterieur, tarif, podcasts_invites";
/** Événement du bloc « À l'agenda », avec ses podcasts invités (« Ce qu'on écoutera ensemble »). */
export type EvenementOnde = HomeEvent & { podcasts_invites?: unknown };

/** « Organisé par PDS », « Proposé par Marie Dupont », ou '' (on ne sait pas qui organise). */
export const origineEvenement = (e: Pick<HomeEvent, "origine" | "propose_par_nom" | "organisateur_exterieur">) =>
  sansOrganisateur(e) ? ""
    : isOrganizedByPds(e) ? "Organisé par PDS"
    : e.propose_par_nom ? `Proposé par ${formatName(e.propose_par_nom)}` : "Proposé par un membre";

/** Vrai si l'événement commence dans les « jours » prochains jours. */
export const dansLesJours = (e: Pick<HomeEvent, "date_debut">, jours: number = LIMITES_ONDE.joursAgenda, maintenant = new Date()) =>
  new Date(e.date_debut).getTime() <= maintenant.getTime() + jours * 24 * 3600_000;

/** Événements publiés à venir (pour cocher dans l'éditeur). */
export const useEvenementsAVenir = () =>
  useQuery({
    queryKey: ["onde-agenda-a-venir"],
    queryFn: async (): Promise<HomeEvent[]> => {
      const { data, error } = await supabase
        .from("evenements")
        .select(EVENEMENT_COLONNES)
        .eq("statut", "publie")
        .or(aVenirFilter())
        .order("date_debut", { ascending: true })
        .limit(100);
      if (error) throw error;
      return (data || []) as HomeEvent[];
    },
  });

/** Événements cochés dans un bloc, relus dans l'agenda : seuls ceux encore publiés reviennent. */
export const useEvenementsChoisis = (ids: string[]) => {
  const liste = [...new Set(ids)].sort();
  return useQuery({
    queryKey: ["onde-agenda-choisis", liste],
    enabled: liste.length > 0,
    staleTime: 60 * 1000,
    queryFn: async (): Promise<EvenementOnde[]> => {
      const { data, error } = await supabase
        .from("evenements")
        .select(EVENEMENT_COLONNES)
        .in("id", liste)
        .eq("statut", "publie")
        .order("date_debut", { ascending: true });
      if (error) throw error;
      return (data || []) as EvenementOnde[];
    },
  });
};

export type PodcastOnde = {
  id: string;
  slug: string | null;
  nom_podcast: string | null;
  prenom: string | null;
  nom: string | null;
  city_name: string | null;
  vignette_url: string | null;
  type_profil: string;
  /** Lien d'écoute de la fiche (public). */
  lien_ecoute?: string | null;
};
const PODCAST_COLONNES = "id, slug, nom_podcast, prenom, nom, city_name, vignette_url, type_profil, lien_ecoute";

/** Podcasts des fiches validées de l'annuaire (pour choisir dans l'éditeur). */
export const usePodcastsAnnuaire = () =>
  useQuery({
    queryKey: ["onde-podcasts-annuaire"],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<PodcastOnde[]> => {
      const { data, error } = await supabase
        .from("podcasts_publics")
        .select(PODCAST_COLONNES)
        .eq("valide", true)
        .eq("type_profil", "podcasteur")
        .order("nom_podcast", { ascending: true });
      if (error) throw error;
      return ((data || []) as PodcastOnde[]).filter(aUnPodcast);
    },
  });

/** Un podcast relu dans l'annuaire (rien si sa fiche n'est plus visible). */
export const usePodcastChoisi = (id?: string) =>
  useQuery({
    queryKey: ["onde-podcast", id],
    enabled: !!id,
    staleTime: 60 * 1000,
    queryFn: async (): Promise<PodcastOnde | null> => {
      const { data, error } = await supabase.from("podcasts_publics").select(PODCAST_COLONNES).eq("id", id!).maybeSingle();
      if (error) throw error;
      return (data as PodcastOnde) ?? null;
    },
  });

/** Fiches du bloc « Podcasts du réseau », relues dans l'annuaire : seules les fiches visibles publiquement reviennent. */
export const usePodcastsChoisis = (ids: string[]) => {
  const liste = [...new Set(ids.filter(Boolean))].sort();
  return useQuery({
    queryKey: ["onde-podcasts-choisis", liste],
    enabled: liste.length > 0,
    staleTime: 60 * 1000,
    queryFn: async (): Promise<PodcastOnde[]> => {
      const { data, error } = await supabase.from("podcasts_publics").select(PODCAST_COLONNES).in("id", liste);
      if (error) throw error;
      return (data || []) as PodcastOnde[];
    },
  });
};

const sansAccents = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr-FR");

/** Recherche par nom du podcast, nom du créateur·ice ou ville, sans tenir compte des accents ni des majuscules. */
export const filtrerPodcasts = <T extends Pick<PodcastOnde, "nom_podcast" | "prenom" | "nom" | "city_name">>(liste: T[], recherche: string): T[] => {
  const mots = sansAccents(recherche).split(/\s+/).filter(Boolean);
  if (!mots.length) return liste;
  return liste.filter((p) => {
    const texte = sansAccents([p.nom_podcast, p.prenom, p.nom, p.city_name].filter(Boolean).join(" "));
    return mots.every((m) => texte.includes(m));
  });
};

/** Carte d'un nouveau membre, telle que la base la renvoie (aucune donnée d'adhésion). */
export type CarteMembre = {
  id: string;
  prenom: string | null;
  nom: string | null;
  photo_url: string | null;
  vignette_url: string | null;
  nom_podcast: string | null;
  ville: string | null;
  slug: string | null;
  type_profil: string;
};

export const useNouveauxMembres = (numeroId: string, blocId: string) =>
  useQuery({
    queryKey: ["onde-nouveaux-membres", numeroId, blocId],
    enabled: !!numeroId && !!blocId,
    staleTime: 60 * 1000,
    queryFn: async (): Promise<CarteMembre[]> => {
      const { data, error } = await supabase.rpc("onde_nouveaux_membres", { _numero_id: numeroId, _bloc_id: blocId });
      if (error) throw error;
      const membres = (data || []) as Omit<CarteMembre, "vignette_url">[];
      if (!membres.length) return [];
      const { data: fiches, error: erreurFiches } = await supabase.from("podcasts_publics")
        .select("id, vignette_url").in("id", membres.map((m) => m.id));
      if (erreurFiches) throw erreurFiches;
      return membres.map((m) => ({ ...m, vignette_url: fiches?.find((p) => p.id === m.id)?.vignette_url || null }));
    },
  });

/** Ligne de suivi pour l'équipe : nombres et noms seulement. */
export type BilanMembres = {
  debut: string;
  fin: string;
  nouveaux: number;
  affiches: string[];
  /** Nouvelles adhésions écartées faute de fiche publique : un nombre, jamais de nom. */
  sans_fiche: number;
  deja: number;
  fige: boolean;
};

export const useBilanMembres = (numeroId: string, blocId: string, mois?: string) =>
  useQuery({
    queryKey: ["onde-bilan", numeroId, blocId, mois],
    enabled: !!numeroId && !!mois,
    queryFn: async (): Promise<BilanMembres | null> => {
      const { data, error } = await supabase.rpc("onde_nouveaux_membres_bilan", { _numero_id: numeroId, _bloc_id: blocId, _mois: mois! });
      if (error) throw error;
      return (data as unknown as BilanMembres) ?? null;
    },
  });

const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;

/** « 3 nouvelles adhésions sur la période, 1 membre cité·e » */
export const ligneBilan = (b: Pick<BilanMembres, "nouveaux" | "affiches">) =>
  `${pluriel(b.nouveaux, "nouvelle adhésion", "nouvelles adhésions")} sur la période, ${pluriel(b.affiches.length, "membre cité·e", "membres cité·es")}`;

/** « 2 nouvelles adhésions sans fiche, non citées » (sans aucun nom). */
export const ligneSansFiche = (n: number) =>
  n === 0 ? "Aucune nouvelle adhésion écartée faute de fiche"
  : n === 1 ? "1 nouvelle adhésion sans fiche, non citée"
  : `${n} nouvelles adhésions sans fiche, non citées`;
