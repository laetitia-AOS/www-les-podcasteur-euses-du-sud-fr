// Tests des fonctions réelles, avec identité, données et transport d'e-mail fictifs.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import * as emails from "../../supabase/functions/_shared/onde-email";
import * as gabarit from "../../supabase/functions/_shared/onde-gabarit";
import * as photoEmail from "../../supabase/functions/_shared/onde-photo-email";

type Handler = (req: Request) => Promise<Response>;
const charger = (fichier: string, modules: Record<string, unknown>, variables: Record<string, string> = {}) => {
  let handler: Handler | undefined;
  const source = readFileSync(resolve(fichier), "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const deno = { env: { get: (nom: string) => variables[nom] }, serve: (h: Handler) => { handler = h; } };
  new Function("require", "Deno", "exports", code)((nom: string) => {
    if (!(nom in modules)) throw new Error(`Module de test manquant : ${nom}`);
    return modules[nom];
  }, deno, {});
  if (!handler) throw new Error("Fonction non chargée");
  return handler;
};

describe("sécurité des avis", () => {
  const executer = async (token?: string) => {
    const insert = vi.fn(async (_valeur: unknown) => ({ error: null }));
    const client = {
      auth: { getUser: vi.fn(async () => ({ data: { user: token === "session-fictive" ? { email: "personne@exemple.invalid", email_confirmed_at: "2026-12-01" } : null }, error: null })) },
      rpc: vi.fn(async () => ({ data: true })),
      from: () => ({ insert }),
    };
    const h = charger("supabase/functions/avis-podcast/index.ts", { "npm:@supabase/supabase-js@2.45.0": { createClient: () => client } }, { SUPABASE_ANON_KEY: "cle-publique-fictive" });
    const r = await h(new Request("https://exemple.invalid", { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: JSON.stringify({ podcast_id: "11111111-1111-1111-1111-111111111111", nom: "Test Fictif", email: "autre@exemple.invalid", note: 4, commentaire: "Avis entièrement fictif", membre: true }) }));
    return { r, insert };
  };
  it("un visiteur ne peut obtenir le badge avec un e-mail ou un booléen saisi", async () => {
    const { r, insert } = await executer();
    expect(r.status).toBe(200);
    expect(insert.mock.calls[0]?.[0]).toMatchObject({ email: "autre@exemple.invalid", membre: false });
  });
  it("l'identité vérifiée remplace l'e-mail fourni pour le badge", async () => {
    const { r, insert } = await executer("session-fictive");
    expect(r.status).toBe(200);
    expect(insert.mock.calls[0]?.[0]).toMatchObject({ email: "personne@exemple.invalid", membre: true });
  });
  it("une fausse session n'enregistre aucun avis", async () => {
    const { r, insert } = await executer("fausse-session");
    expect(r.status).toBe(401);
    expect(insert).not.toHaveBeenCalled();
  });
});

describe("autorisation du rapport hebdomadaire", () => {
  it("un appel non autorisé ne lit rien et n'envoie rien", async () => {
    const client = vi.fn();
    const envoyer = vi.fn();
    const auth = vi.fn(() => new Response("Unauthorized", { status: 401 }));
    const h = charger("supabase/functions/rapport-hebdo/index.ts", {
      "npm:@supabase/supabase-js@2.45.0": { createClient: client },
      "../_shared/notifications.ts": { envoyer },
      "../_shared/transactional-email-templates/rapport-semaine.tsx": { DESTINATAIRE_RAPPORT: "test@exemple.invalid" },
      "../_shared/cron-auth.ts": { authenticateCronRequest: auth },
    });
    expect((await h(new Request("https://exemple.invalid", { method: "POST" }))).status).toBe(401);
    expect(client).not.toHaveBeenCalled();
    expect(envoyer).not.toHaveBeenCalled();
  });
});

describe("aperçu privé de L'Onde", () => {
  it("intègre les images sans lien partageable et refuse un ancien éditeur", async () => {
    let roles = ["editeur"];
    const photo = "https://abcd.supabase.co/functions/v1/onde-media/11111111-1111-1111-1111-111111111111/couverture.jpg";
    const numero = { id: "11111111-1111-1111-1111-111111111111", numero: 99, mois: "2026-12-01", titre: "Essai fictif", chapeau: "", slug: "essai-fictif", couverture_url: photo, couverture_alt: "Image fictive", audio_url: null, blocs: [], statut: "brouillon" };
    const client = {
      auth: { getUser: async () => ({ data: { user: { id: "22222222-2222-2222-2222-222222222222" } } }) },
      from: (table: string) => ({ select: () => ({ eq: () => table === "user_roles"
        ? Promise.resolve({ data: roles.map((role) => ({ role })) })
        : { maybeSingle: async () => ({ data: numero }) } }) }),
      rpc: async () => ({ data: null }),
    };
    const h = charger("supabase/functions/onde-envoi/index.ts", {
      "npm:@supabase/supabase-js@2.45.0": { createClient: () => client },
      "../_shared/onde-email.ts": emails,
      "../_shared/onde-gabarit.ts": gabarit,
      "../_shared/onde-photo-email.ts": photoEmail,
      "../_shared/resend.ts": { resendConfigure: () => false },
    }, { SUPABASE_URL: "https://abcd.supabase.co", SUPABASE_ANON_KEY: "cle-publique-fictive", SUPABASE_SERVICE_ROLE_KEY: "cle-serveur-fictive" });
    const transport = vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { headers: { "Content-Type": "image/jpeg" } }));
    vi.stubGlobal("fetch", transport);
    try {
      const requete = () => new Request("https://exemple.invalid", { method: "POST", headers: { Authorization: "Bearer session-fictive" }, body: JSON.stringify({ action: "apercu", numero_id: numero.id }) });
      const r = await h(requete());
      expect(r.status).toBe(200);
      expect(r.headers.get("Cache-Control")).toBe("no-store");
      const e = await r.json();
      expect(e.html).toContain('src="data:image/jpeg;base64,AQID"');
      expect(e.html).not.toContain("signedUrl");
      expect(e.html).not.toContain("/render/image/sign/");
      roles = [];
      expect((await h(requete())).status).toBe(403);
      expect(transport).toHaveBeenCalledTimes(1);
    } finally { vi.unstubAllGlobals(); }
  });
});
describe("photos préparées avant l'e-mail de test de L'Onde", () => {
  const photo = "https://abcd.supabase.co/functions/v1/onde-media/11111111-1111-1111-1111-111111111111/couverture.jpg";
  const numero = { id: "11111111-1111-1111-1111-111111111111", numero: 99, mois: "2026-12-01", titre: "Essai fictif", chapeau: "", slug: "essai-fictif", couverture_url: photo, couverture_alt: "Image fictive", audio_url: null, blocs: [], statut: "publie", updated_at: "2026-12-01T10:00:00Z" };
  const executer = async (etatPhoto: string) => {
    const ordre: string[] = [];
    const client = {
      auth: { getUser: async () => ({ data: { user: { id: "22222222-2222-2222-2222-222222222222", email: "essai@exemple.invalid" } } }) },
      from: (table: string) => ({ select: () => ({ eq: () => table === "user_roles"
        ? Promise.resolve({ data: [{ role: "admin" }] })
        : { maybeSingle: async () => ({ data: numero }) } }) }),
      rpc: async () => ({ data: null }),
    };
    const resendEnvoyer = vi.fn(async () => { ordre.push("e-mail"); return { ok: true, id: "fictif" }; });
    const h = charger("supabase/functions/onde-envoi/index.ts", {
      "npm:@supabase/supabase-js@2.45.0": { createClient: () => client },
      "../_shared/onde-email.ts": emails,
      "../_shared/onde-gabarit.ts": gabarit,
      "../_shared/onde-photo-email.ts": photoEmail,
      "../_shared/resend.ts": { resendConfigure: () => true, resendEnvoyer },
    }, { SUPABASE_URL: "https://abcd.supabase.co", SUPABASE_ANON_KEY: "cle-publique-fictive", SUPABASE_SERVICE_ROLE_KEY: "cle-serveur-fictive" });
    let actives = 0, max = 0;
    const transport = vi.fn(async (u: string) => {
      ordre.push(String(u));
      actives++; max = Math.max(max, actives);
      await new Promise((r) => setTimeout(r, 2));
      actives--;
      return new Response(new Uint8Array([0xff, 0xd8, 0xff]), { headers: { "Content-Type": "image/jpeg", "X-Onde-Photo": etatPhoto } });
    });
    vi.stubGlobal("fetch", transport);
    vi.stubGlobal("setTimeout", ((f: () => void) => { queueMicrotask(f); return 0; }) as never);
    try {
      const r = await h(new Request("https://exemple.invalid", { method: "POST", headers: { Authorization: "Bearer session-fictive" }, body: JSON.stringify({ action: "test", numero_id: numero.id }) }));
      return { r, ordre, resendEnvoyer, max };
    } finally { vi.unstubAllGlobals(); }
  };

  it("prépare chaque photo une par une avant l'e-mail de test", async () => {
    const { r, ordre, resendEnvoyer, max } = await executer("produite");
    expect(r.status).toBe(200);
    expect(resendEnvoyer).toHaveBeenCalledTimes(1);
    expect(ordre[0]).toMatch(new RegExp(`^${photo.replace(/[.?]/g, "\\$&")}\\?l=1120&v=p[a-z0-9]+$`));
    expect(ordre[ordre.length - 1]).toBe("e-mail");
    expect(max).toBe(1);
  });

  it("n'envoie rien si une photo n'a pas pu être stockée", async () => {
    const { r, resendEnvoyer } = await executer("originale");
    expect(r.status).toBe(503);
    expect((await r.json()).error).toBe("Photos pas prêtes, réessaie dans une minute.");
    expect(resendEnvoyer).not.toHaveBeenCalled();
  });
});
