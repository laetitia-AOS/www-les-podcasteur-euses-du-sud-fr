import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { lireCompteurs, pageRobots, type Compteurs } from "./src/lib/recensementVitrine";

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
    const url = env.VITE_SUPABASE_URL, cle = env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (url && cle) {
      try {
        const r = await fetch(`${url}/rest/v1/rpc/recensement_compteurs`, {
          method: "POST", headers: { apikey: cle, Authorization: `Bearer ${cle}`, "Content-Type": "application/json" }, body: "{}",
          signal: AbortSignal.timeout(8000),
        });
        if (r.ok) compteurs = lireCompteurs(await r.json());
      } catch { /* base injoignable pendant la fabrication : la page est écrite sans chiffres */ }
    }
    mkdirSync(path.join(dist, "recensement"), { recursive: true });
    writeFileSync(path.join(dist, "recensement", "index.html"), pageRobots(index, compteurs));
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
