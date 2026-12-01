// L'Onde du Sud : lecture publique des fichiers (couverture, photos, MP3) d'un numéro PUBLIÉ,
// et des fichiers déposés par les membres (dossier depots/), seulement une fois le dépôt publié dans un numéro.
// Les fichiers d'un brouillon ne sont jamais servis ici (l'équipe les voit par des liens temporaires).
// La demande de portion (« Range ») est transmise, pour pouvoir avancer dans un MP3.
// « ?l=1120 » : photo réduite pour l'e-mail, produite une fois puis gardée dans « _email/ » (même espace privé) ;
// si la réduction est impossible, l'originale de moins de 1 Mo est servie plutôt qu'une image cassée.
import { createClient } from "npm:@supabase/supabase-js@2";
import { jpegEmail, type OutilImage } from "../_shared/onde-image.ts";
import { COTE_VIGNETTE_EMAIL, LARGEUR_PHOTO_EMAIL, QUALITE_PHOTO_EMAIL } from "../_shared/onde-gabarit.ts";
import { CACHE_ORIGINALE, CACHE_STOCKEE, ORIGINALE_MAX, cheminEmail, fileReduction, photoEmail } from "../_shared/onde-photo-email.ts";

const CHEMIN = /\/onde-media\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/([A-Za-z0-9_-]+)\.(jpg|png|webp|mp3)$/;
// Lot 5 : fichier déposé par un·e membre, servi seulement quand le dépôt est dans un numéro publié
const CHEMIN_DEPOT = /\/onde-media\/depots\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/([A-Za-z0-9_-]+)\.(jpg|png|webp|mp3)$/;
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp3: "audio/mpeg" };
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "range, authorization, x-client-info, apikey, content-type",
  "Access-Control-Expose-Headers": "content-length, content-range, accept-ranges, x-onde-photo",
};

// Réductions de photos une par une dans cette instance (voir _shared/onde-photo-email.ts).
const file = fileReduction();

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
  // Version e-mail (?l=1120, vignette carrée avec &c=1 ; « v » ignoré) : servie depuis le stockage quand elle existe.
  const params = new URL(req.url).searchParams;
  const reduite = ext !== "mp3" && params.get("l") === String(LARGEUR_PHOTO_EMAIL);
  if (reduite) {
    const carre = params.get("c") === "1";
    const taille = carre ? `width=${COTE_VIGNETTE_EMAIL}&height=${COTE_VIGNETTE_EMAIL}&resize=cover` : `width=${LARGEUR_PHOTO_EMAIL}`;
    const auth = { Authorization: `Bearer ${cle}`, apikey: cle };
    const cache = cheminEmail(objet, carre);
    const photo = await photoEmail({
      lireStockee: async () => {
        const s = await fetch(`${url}/storage/v1/object/onde/${cache}`, { method: req.method, headers: auth });
        if (!s.ok) { await s.body?.cancel(); return null; }
        return { corps: s.body, taille: s.headers.get("content-length") };
      },
      // Une réduction à la fois dans cette instance : plusieurs décodages en même temps saturent la fonction.
      produire: () => file(cache, async () => {
        // La réduction du stockage d'abord ; si elle n'est pas disponible, la photo d'origine est réduite ici.
        let source = await fetch(`${url}/storage/v1/render/image/authenticated/onde/${objet}?${taille}&quality=${QUALITE_PHOTO_EMAIL}`, { headers: auth });
        if (!source.ok) {
          await source.body?.cancel();
          source = await fetch(`${url}/storage/v1/object/onde/${objet}`, { headers: auth });
          if (!source.ok) { await source.body?.cancel(); throw new Error("Original introuvable"); }
        }
        // Chargé ici seulement, et depuis deno.land (version WebAssembly) : la version « npm » fait planter toute la fonction au démarrage.
        const { Image } = await import("https://deno.land/x/imagescript@1.3.0/mod.ts");
        return jpegEmail(Image as unknown as OutilImage, new Uint8Array(await source.arrayBuffer()), carre ? COTE_VIGNETTE_EMAIL : undefined);
      }),
      stocker: async (jpg) => {
        const { error } = await admin.storage.from("onde").upload(cache, jpg, { contentType: "image/jpeg", upsert: true, cacheControl: "86400" });
        if (error) throw error;
        return true;
      },
      lireOriginale: async () => {
        const o = await fetch(`${url}/storage/v1/object/onde/${objet}`, { headers: auth });
        if (!o.ok) { await o.body?.cancel(); return null; }
        const lg = Number(o.headers.get("content-length") || 0);
        if (lg >= ORIGINALE_MAX) { await o.body?.cancel(); return null; }
        return { octets: new Uint8Array(await o.arrayBuffer()), type: TYPES[ext] };
      },
      journal: (m, e) => console.error("onde-media :", m, objet, e instanceof Error ? e.message : e),
    });
    if (!photo) return new Response("Image indisponible", { status: 503, headers: { ...CORS, "Cache-Control": "no-store" } });
    const h: Record<string, string> = {
      ...CORS, "Content-Type": photo.type, "X-Content-Type-Options": "nosniff", "X-Onde-Photo": photo.etat,
      "Cache-Control": photo.etat === "originale" || photo.etat === "non_stockee" ? CACHE_ORIGINALE : CACHE_STOCKEE,
    };
    if (photo.etat === "stockee") {
      if (photo.taille) h["Content-Length"] = photo.taille;
      return new Response(req.method === "HEAD" ? null : photo.corps, { headers: h });
    }
    h["Content-Length"] = String(photo.octets.length);
    return new Response(req.method === "HEAD" ? null : photo.octets, { headers: h });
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
