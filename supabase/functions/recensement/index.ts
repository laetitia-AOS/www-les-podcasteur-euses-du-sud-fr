// « On se compte » : seul chemin d'écriture du recensement (réponse anonyme, « Être visible », « Recevoir les résultats », « Ajoute ton réseau »).
// Chaque champ est vérifié ici (listes de _shared/recensement.ts) puis par les contraintes de la base.
// Aucune donnée sur la personne n'est gardée avec une réponse : ni adresse réseau, ni navigateur, ni compte.
// La limite d'envois s'appuie sur une empreinte brouillée (sel + jour + formulaire + connexion), rangée à part et effacée après 24 h.
import { createClient } from "npm:@supabase/supabase-js@2.45.0";
import { CHAMP_PIEGE, nettoyerReponse, nettoyerReseau, nettoyerResultats, nettoyerVisible, relaisPropre } from "../_shared/recensement.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const refus = (error: string, status = 400) => json({ error }, status);

const sha256 = async (s: string) => {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
};

const ACTIONS = ["reponse", "visible", "resultats", "reseau"] as const;
type Action = (typeof ACTIONS)[number];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return refus("Méthode non autorisée.", 405);

  const brut = await req.text().catch(() => "");
  if (brut.length > 8000) return refus("Envoi trop long.", 413);
  let body: Record<string, unknown>;
  try {
    const p = JSON.parse(brut || "null");
    if (!p || typeof p !== "object" || Array.isArray(p)) throw new Error();
    body = p;
  } catch { return refus("Envoi illisible."); }

  const action = ACTIONS.find((a) => a === body.action) as Action | undefined;
  if (!action) return refus("Envoi illisible.");
  const donnees = body.donnees;

  // Champ piège rempli : un robot. On répond comme si tout allait bien, sans rien garder.
  const piege = body[CHAMP_PIEGE];
  if (piege !== undefined && piege !== null && piege !== "") return json({ ok: true, orientation: "aucun" });

  const propre = action === "reponse" ? nettoyerReponse(donnees) : action === "visible" ? nettoyerVisible(donnees)
    : action === "reseau" ? nettoyerReseau(donnees) : nettoyerResultats(donnees);
  if (propre.ok === false) return refus(propre.erreur);

  const sel = Deno.env.get("STATS_SEL");
  if (!sel) return refus("Le questionnaire n'est pas disponible pour le moment.", 503);
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "inconnue";
  const jour = new Date().toISOString().slice(0, 10);
  const empreinte = await sha256(`recensement|${action}|${sel}|${jour}|${ip}`);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: libre, error: eLimite } = await admin.rpc("recensement_limite", { _empreinte: empreinte });
  if (eLimite) { console.error("recensement_limite:", eLimite.message); return refus("L'envoi n'a pas pu être enregistré. Réessaie.", 500); }
  if (!libre) return refus("Trop d'envois depuis cette connexion. Réessaie dans une heure.", 429);

  const echec = (e: { code?: string; message: string }) => {
    if (e.code === "P0001") return refus(e.message);
    // Contrainte de la base refusée : la valeur n'est pas dans les listes prévues.
    if (e.code === "23514" || e.code === "23502") return refus("Une réponse n'est pas dans les choix prévus.");
    console.error(`recensement ${action}:`, e.code, e.message);
    return refus("L'envoi n'a pas pu être enregistré. Réessaie.", 500);
  };

  if (action === "reponse") {
    const { error } = await admin.rpc("recensement_repondre", { _d: propre.donnees, _relais: relaisPropre(body.reseau) ?? "" });
    return error ? echec(error) : json({ ok: true });
  }
  if (action === "visible") {
    const { data, error } = await admin.rpc("recensement_rendre_visible", { _d: { ...propre.donnees, consentement: true } });
    if (error) return echec(error);
    const r = (data || {}) as { orientation?: string; reseau_nom?: string | null; reseau_lien?: string | null };
    return json({ ok: true, orientation: r.orientation || "aucun", reseau_nom: r.reseau_nom ?? null, reseau_lien: r.reseau_lien ?? null });
  }
  if (action === "reseau") {
    // Toujours « en attente » : rien n'est affiché avant la validation d'un·e admin, et le contact n'est jamais renvoyé.
    const { error } = await admin.rpc("recensement_signaler_reseau", { _d: propre.donnees });
    return error ? echec(error) : json({ ok: true });
  }
  const { error } = await admin.rpc("recensement_inscrire_resultats", { _email: (propre.donnees as { email: string }).email, _consentement: true });
  return error ? echec(error) : json({ ok: true });
});
