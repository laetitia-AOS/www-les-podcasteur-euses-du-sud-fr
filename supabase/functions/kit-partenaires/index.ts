// Kit partenaires : les logos de l'association, dans l'espace privé « kit-partenaires ».
// - GET sans nom : liste publique des fichiers présents (parmi les 9 emplacements fixes).
// - GET /<nom> : sert un fichier au public (?dl=1 pour le télécharger). Rien d'autre que les 9 noms attendus.
// - POST (admins) : dépose ou remplace un fichier après contrôle du nom, du poids (2 Mo) et du contenu
//   (PNG réel ; SVG sans script, sans attribut « on…= » ni lien externe).
// - DELETE ?nom= (admins) : retire un fichier.
// Personne n'écrit directement dans l'espace de stockage : aucune règle d'écriture n'y est ouverte.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders as base } from "npm:@supabase/supabase-js@2/cors";
import { BUCKET_KIT, FICHIERS_KIT, TAILLE_MAX_KIT, mimeKit, verifierFichierKit } from "../_shared/kit-partenaires.ts";

const cors = { ...base, "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS" };
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store", ...extra } });

const url = Deno.env.get("SUPABASE_URL")!;
const service = () => createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

/** Admin : session obligatoire, rôle relu en base. Renvoie la réponse de refus, ou rien si la personne est admin. */
const refusNonAdmin = async (req: Request): Promise<Response | null> => {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = token ? await createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!).auth.getUser(token) : { data: { user: null } };
  if (!u?.user) return json({ error: "Connectez-vous pour gérer le kit partenaires." }, 401);
  const { data: roles, error } = await service().from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "admin");
  if (error) return json({ error: "Action impossible pour le moment." }, 500);
  if (!roles?.length) return json({ error: "Seul·es les admins peuvent gérer le kit partenaires." }, 403);
  return null;
};

const lister = async () => {
  const { data, error } = await service().storage.from(BUCKET_KIT).list("", { limit: 100 });
  if (error) throw error;
  return (data || [])
    .filter((f) => FICHIERS_KIT.includes(f.name))
    .map((f) => ({ nom: f.name, maj: f.updated_at || f.created_at || "", taille: Number(f.metadata?.size ?? 0) }));
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const adresse = new URL(req.url);

    if (req.method === "GET") {
      const dernier = decodeURIComponent(adresse.pathname.split("/").filter(Boolean).pop() || "");
      if (!FICHIERS_KIT.includes(dernier)) {
        if (dernier !== "kit-partenaires") return json({ error: "Fichier inconnu." }, 404);
        return json({ fichiers: await lister() });
      }
      const { data, error } = await service().storage.from(BUCKET_KIT).download(dernier);
      if (error || !data) return json({ error: "Fichier pas encore déposé." }, 404);
      const headers: Record<string, string> = {
        ...cors,
        "Content-Type": mimeKit(dernier),
        "Cache-Control": adresse.searchParams.has("v") ? "public, max-age=86400" : "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
        // Un SVG ouvert seul dans un onglet ne peut ni exécuter de script ni charger de ressource
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      };
      if (adresse.searchParams.get("dl") === "1") headers["Content-Disposition"] = `attachment; filename="${dernier}"`;
      return new Response(data, { headers });
    }

    if (req.method === "POST") {
      // Le contenu est lu avant de répondre (sinon l'envoi reste bloqué côté navigateur)
      if (Number(req.headers.get("Content-Length") || 0) > TAILLE_MAX_KIT + 64 * 1024) {
        await req.body?.cancel();
        return json({ error: "Fichier trop lourd : 2 Mo au maximum." }, 413);
      }
      const form = await req.formData().catch(() => null);
      const refus = await refusNonAdmin(req);
      if (refus) return refus;
      if (!form) return json({ error: "Envoi invalide." }, 400);
      const nom = String(form.get("nom") || "");
      const file = form.get("file");
      if (!FICHIERS_KIT.includes(nom)) return json({ error: "Emplacement inconnu." }, 400);
      if (!(file instanceof File)) return json({ error: "Aucun fichier reçu." }, 400);
      if (file.size > TAILLE_MAX_KIT) return json({ error: "Fichier trop lourd : 2 Mo au maximum." }, 400);
      const octets = new Uint8Array(await file.arrayBuffer());
      const controle = verifierFichierKit(nom, octets);
      if (controle.ok === false) return json({ error: controle.erreur }, 400);
      const { error } = await service().storage.from(BUCKET_KIT).upload(nom, octets, { contentType: controle.mime, upsert: true, cacheControl: "3600" });
      if (error) { console.error("kit-partenaires dépôt:", error.message); return json({ error: "Le fichier n'a pas pu être enregistré." }, 500); }
      return json({ ok: true, fichiers: await lister() });
    }

    if (req.method === "DELETE") {
      const refus = await refusNonAdmin(req);
      if (refus) return refus;
      const nom = adresse.searchParams.get("nom") || "";
      if (!FICHIERS_KIT.includes(nom)) return json({ error: "Emplacement inconnu." }, 400);
      const { error } = await service().storage.from(BUCKET_KIT).remove([nom]);
      if (error) return json({ error: "Le fichier n'a pas pu être retiré." }, 500);
      return json({ ok: true, fichiers: await lister() });
    }

    return json({ error: "Méthode non autorisée." }, 405);
  } catch (e) {
    console.error("kit-partenaires:", e instanceof Error ? e.message : e);
    return json({ error: "Action impossible pour le moment." }, 500);
  }
});
