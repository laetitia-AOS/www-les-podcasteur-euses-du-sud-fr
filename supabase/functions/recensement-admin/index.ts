// « On se compte » : logos des réseaux, dans l'espace privé « recensement-logos ».
// - GET ?logo=<nom> : sert un logo au public (seuls les noms produits ici sont acceptés).
// - POST (admins) : dépose le logo d'un réseau après contrôle du poids et du contenu réel (PNG, JPG, SVG nettoyé),
//   ou le retire (action « retirer »). Le rôle admin est relu en base à chaque appel.
// Personne n'écrit directement dans l'espace de stockage : aucune règle d'écriture n'y est ouverte.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders as base } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { BUCKET_LOGOS, RE_NOM_LOGO, TAILLE_MAX_LOGO, mimeLogo, verifierLogo } from "../_shared/recensement-logo.ts";

const cors = { ...base, "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const url = Deno.env.get("SUPABASE_URL")!;
const service = () => createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const Champs = z.object({ action: z.enum(["logo", "retirer"]), reseau: z.string().uuid() });

/** Admin : session obligatoire, rôle relu en base. Renvoie la réponse de refus, ou rien si la personne est admin. */
const refusNonAdmin = async (req: Request): Promise<Response | null> => {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = token ? await createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!).auth.getUser(token) : { data: { user: null } };
  if (!u?.user) return json({ error: "Connectez-vous pour gérer les réseaux du recensement." }, 401);
  const { data: roles, error } = await service().from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "admin");
  if (error) return json({ error: "Action impossible pour le moment." }, 500);
  if (!roles?.length) return json({ error: "Seul·es les admins peuvent gérer les réseaux du recensement." }, 403);
  return null;
};

/** Nom du fichier rangé derrière l'adresse d'un logo servi par cette fonction (rien pour un logo venu d'ailleurs). */
const fichierDe = (logo: string | null): string | null => {
  if (!logo) return null;
  try {
    const nom = new URL(logo).searchParams.get("logo") || "";
    return logo.startsWith(`${url}/functions/v1/recensement-admin?`) && RE_NOM_LOGO.test(nom) ? nom : null;
  } catch { return null; }
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (req.method === "GET") {
      const nom = new URL(req.url).searchParams.get("logo") || "";
      if (!RE_NOM_LOGO.test(nom)) return json({ error: "Logo inconnu." }, 404);
      const { data, error } = await service().storage.from(BUCKET_LOGOS).download(nom);
      if (error || !data) return json({ error: "Logo inconnu." }, 404);
      return new Response(data, {
        headers: {
          ...cors,
          "Content-Type": mimeLogo(nom),
          "Cache-Control": "public, max-age=86400",
          "X-Content-Type-Options": "nosniff",
          // Un SVG ouvert seul dans un onglet ne peut ni exécuter de script ni charger de ressource
          "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        },
      });
    }

    if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
    if (Number(req.headers.get("Content-Length") || 0) > TAILLE_MAX_LOGO + 64 * 1024) {
      await req.body?.cancel();
      return json({ error: "Logo trop lourd : 2 Mo au maximum." }, 413);
    }
    // Le contenu est lu avant de répondre (sinon l'envoi reste bloqué côté navigateur)
    const form = await req.formData().catch(() => null);
    const refus = await refusNonAdmin(req);
    if (refus) return refus;
    if (!form) return json({ error: "Envoi invalide." }, 400);
    const champs = Champs.safeParse({ action: form.get("action"), reseau: form.get("reseau") });
    if (!champs.success) return json({ error: "Envoi invalide." }, 400);
    const { action, reseau } = champs.data;

    const admin = service();
    const { data: ligne, error: eLigne } = await admin.from("recensement_reseaux").select("id, logo").eq("id", reseau).maybeSingle();
    if (eLigne) throw eLigne;
    if (!ligne) return json({ error: "Réseau introuvable." }, 404);
    const ancien = fichierDe(ligne.logo);

    if (action === "retirer") {
      const { error } = await admin.from("recensement_reseaux").update({ logo: null }).eq("id", reseau);
      if (error) throw error;
      if (ancien) await admin.storage.from(BUCKET_LOGOS).remove([ancien]);
      return json({ ok: true, logo: null });
    }

    const file = form.get("file");
    if (!(file instanceof File)) return json({ error: "Aucun fichier reçu." }, 400);
    if (file.size > TAILLE_MAX_LOGO) return json({ error: "Logo trop lourd : 2 Mo au maximum." }, 400);
    const controle = verifierLogo(new Uint8Array(await file.arrayBuffer()));
    if (controle.ok === false) return json({ error: controle.erreur }, 400);
    const nom = `${reseau}-${Date.now()}.${controle.ext}`;
    const { error: eDepot } = await admin.storage.from(BUCKET_LOGOS).upload(nom, controle.octets, { contentType: controle.mime, upsert: false, cacheControl: "86400" });
    if (eDepot) { console.error("recensement-admin dépôt:", eDepot.message); return json({ error: "Le logo n'a pas pu être enregistré." }, 500); }
    const logo = `${url}/functions/v1/recensement-admin?logo=${nom}`;
    const { error: eMaj } = await admin.from("recensement_reseaux").update({ logo }).eq("id", reseau);
    if (eMaj) { await admin.storage.from(BUCKET_LOGOS).remove([nom]); throw eMaj; }
    if (ancien) await admin.storage.from(BUCKET_LOGOS).remove([ancien]);
    return json({ ok: true, logo });
  } catch (e) {
    console.error("recensement-admin:", e instanceof Error ? e.message : e);
    return json({ error: "Action impossible pour le moment." }, 500);
  }
});
