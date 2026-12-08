import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { SEUIL_COMPTEUR_DEFAUT, lireCompteurs, lireSeuil, pageRobots, type Compteurs, type PodcastRecense, type ReseauPublic } from "./src/lib/recensementVitrine";

/**
 * Écrit dist/recensement/index.html à la fabrication du site : la même application, avec le titre, la description,
 * l'image de partage, les questions fréquentes et le contenu de « On se compte » en clair, pour les robots qui
 * n'exécutent pas le JavaScript. Les chiffres sont ceux du moment de la publication ; sans réponse de la base, ils sont omis.
 */
const pageRecensement = (env: Record<string, string>): Plugin => {
  let dist = path.resolve(__dirname, "dist");
  return {
  name: "page-recensement",
  apply: "build",
  configResolved(config) { dist = path.resolve(config.root, config.build.outDir); },
  async closeBundle() {
    let index: string;
    try { index = readFileSync(path.join(dist, "index.html"), "utf8"); } catch { return; }
    let compteurs: Compteurs | null = null;
    let seuil = SEUIL_COMPTEUR_DEFAUT;
    let podcasts: PodcastRecense[] = [];
    let reseaux: ReseauPublic[] = [];
    const url = env.VITE_SUPABASE_URL, cle = env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (url && cle) {
      try {
        const lire = (fonction: string) => fetch(`${url}/rest/v1/rpc/${fonction}`, {
          method: "POST", headers: { apikey: cle, Authorization: `Bearer ${cle}`, "Content-Type": "application/json" }, body: "{}",
          signal: AbortSignal.timeout(8000),
        });
        const [r, e, p, n] = await Promise.all([lire("recensement_compteurs"), lire("recensement_etat"), lire("recensement_visibles_publics"), lire("recensement_reseaux_publics")]);
        if (r.ok) compteurs = lireCompteurs(await r.json());
        if (e.ok) seuil = lireSeuil(await e.json());
        if (p.ok) { const lignes = await p.json(); if (Array.isArray(lignes)) podcasts = lignes as PodcastRecense[]; }
        if (n.ok) { const lignes = await n.json(); if (Array.isArray(lignes)) reseaux = lignes as ReseauPublic[]; }
      } catch { /* base injoignable pendant la fabrication : la page est écrite sans chiffres */ }
    }
    mkdirSync(path.join(dist, "recensement"), { recursive: true });
    writeFileSync(path.join(dist, "recensement", "index.html"), pageRobots(index, compteurs, seuil, podcasts, reseaux));
  },
  };
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger(), pageRecensement(loadEnv(mode, process.cwd(), "VITE_"))].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
