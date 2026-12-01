// L'Onde du Sud : lecture publique des fichiers (couverture, photos, MP3) d'un numéro PUBLIÉ,
// et des fichiers déposés par les membres (dossier depots/), seulement une fois le dépôt publié dans un numéro.
// Les fichiers d'un brouillon ne sont jamais servis ici (l'équipe les voit par des liens temporaires).
// La demande de portion (« Range ») est transmise, pour pouvoir avancer dans un MP3.
// « ?l=1120 » : photo réduite pour l'e-mail (jamais l'originale dans un e-mail), fabriquée par le stockage.
import { createClient } from "npm:@supabase/supabase-js@2";
import { jpegEmail, type OutilImage } from "../_shared/onde-image.ts";
import { COTE_VIGNETTE_EMAIL, LARGEUR_PHOTO_EMAIL, QUALITE_PHOTO_EMAIL } from "../_shared/onde-gabarit.ts";

const CHEMIN = /\/onde-media\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/([A-Za-z0-9_-]+)\.(jpg|png|webp|mp3)$/;
// Lot 5 : fichier déposé par un·e membre, servi seulement quand le dépôt est dans un numéro publié
const CHEMIN_DEPOT = /\/onde-media\/depots\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/([A-Za-z0-9_-]+)\.(jpg|png|webp|mp3)$/;
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp3: "audio/mpeg" };
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "range, authorization, x-client-info, apikey, content-type",
  "Access-Control-Expose-Headers": "content-length, content-range, accept-ranges",
};

// Une réponse « introuvable » n'est jamais gardée en cache : un fichier demandé avant la publication
// doit s'afficher dès que le numéro est publié.
const introuvable = () =>
  new Response("Fichier introuvable", { status: 404, headers: { ...CORS, "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Méthode non autorisée", { status: 405, headers: CORS });

  const chemin = new URL(req.url).pathname;
  const d = chemin.match(CHEMIN_DEPOT);
  const m = d ? null : chemin.match(CHEMIN);
  if (!d && !m) return introuvable();
  const [, dossier, nom, ext] = (d || m)!;

  const url = Deno.env.get("SUPABASE_URL")!;
  const cle = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(url, cle, { auth: { persistSession: false } });
  if (d) {
    const { data: publie } = await admin.rpc("onde_depot_publie", { _id: dossier });
    if (!Array.isArray(publie) || !publie.length) return introuvable();
  } else {
    const { data: numero } = await admin.from("onde_numeros").select("id").eq("id", dossier).eq("statut", "publie").maybeSingle();
    if (!numero) return introuvable();
  }
  const objet = d ? `depots/${dossier}/${nom}.${ext}` : `${dossier}/${nom}.${ext}`;

  const headers: Record<string, string> = { Authorization: `Bearer ${cle}`, apikey: cle };
  const range = req.headers.get("Range");
  if (range && /^bytes=\d*-\d*$/.test(range)) headers.Range = range;
  // Demande d'une image légère : si la réduction échoue, jamais de repli sur l'originale.
  const params = new URL(req.url).searchParams;
  const reduite = ext !== "mp3" && params.get("l") === String(LARGEUR_PHOTO_EMAIL);
  // « c=1 » : vignette carrée d'une galerie, recadrée au centre
  const taille = reduite && params.get("c") === "1" ? `width=${COTE_VIGNETTE_EMAIL}&height=${COTE_VIGNETTE_EMAIL}&resize=cover` : `width=${LARGEUR_PHOTO_EMAIL}`;
  if (reduite) {
    const cote = params.get("c") === "1" ? COTE_VIGNETTE_EMAIL : undefined;
    const auth = { Authorization: `Bearer ${cle}`, apikey: cle };
    try {
      // La réduction du stockage d'abord ; si elle n'est pas disponible, la photo d'origine est réduite ici.
      let source = await fetch(`${url}/storage/v1/render/image/authenticated/onde/${objet}?${taille}&quality=${QUALITE_PHOTO_EMAIL}`, { headers: auth });
      if (!source.ok) {
        await source.body?.cancel();
        source = await fetch(`${url}/storage/v1/object/onde/${objet}`, { headers: auth });
        if (!source.ok) { await source.body?.cancel(); return introuvable(); }
      }
      // Chargé ici seulement, et depuis deno.land (version WebAssembly) : la version « npm » fait planter toute la fonction au démarrage.
      const { Image } = await import("https://deno.land/x/imagescript@1.3.0/mod.ts");
      const jpg = await jpegEmail(Image as unknown as OutilImage, new Uint8Array(await source.arrayBuffer()), cote);
      return new Response(req.method === "HEAD" ? null : jpg, { headers: { ...CORS, "Content-Type": "image/jpeg", "Content-Length": String(jpg.length), "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" } });
    } catch (e) {
      console.error("onde-media : image réduite indisponible", objet, e instanceof Error ? e.message : e);
      return new Response("Image réduite indisponible", { status: 503, headers: { ...CORS, "Cache-Control": "no-store" } });
    }
  }
  const r = await fetch(`${url}/storage/v1/object/onde/${objet}`, { method: req.method, headers });
  if (!r.ok && r.status !== 206) {
    await r.body?.cancel();
    return introuvable();
  }

  const out = new Headers(CORS);
  out.set("Content-Type", TYPES[ext]);
  out.set("Cache-Control", "public, max-age=3600");
  out.set("Accept-Ranges", "bytes");
  out.set("X-Content-Type-Options", "nosniff");
  for (const h of ["content-length", "content-range", "etag", "last-modified"]) {
    const v = r.headers.get(h);
    if (v) out.set(h, v);
  }
  return new Response(req.method === "HEAD" ? null : r.body, { status: r.status, headers: out });
});
