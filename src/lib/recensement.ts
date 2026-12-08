// « On se compte » côté navigateur : envoi vers la fonction serveur et repères gardés dans le navigateur.
// Les questions, les choix et les règles de vérification sont partagés avec le serveur.
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { CHAMP_PIEGE } from "../../supabase/functions/_shared/recensement";

export * from "../../supabase/functions/_shared/recensement";

/** Adresse de contact du site, pour faire supprimer ses coordonnées. */
export const EMAIL_CONTACT = "contact@podcasteusesdusud.fr";

export type Orientation = { orientation: "pds" | "outremer" | "reseau" | "aucun"; reseau_nom: string | null; reseau_lien: string | null };
type Retour = { ok: true; orientation?: Orientation } | { ok: false; erreur: string };

/** Seul chemin d'écriture : la fonction serveur « recensement ». */
export const envoyerRecensement = async (
  action: "reponse" | "visible" | "resultats",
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
