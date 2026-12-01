import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { lireAvis } from "./OndeAvis";

describe("lien d'avis de L'Onde", () => {
  const n = "11111111-1111-4111-8111-111111111111";
  it("accepte un numéro bien formé avec « oui » ou « bof »", () => {
    expect(lireAvis(n, "oui")).toEqual({ numero: n, valeur: "oui" });
    expect(lireAvis(n, "bof")).toEqual({ numero: n, valeur: "bof" });
  });
  it("n'envoie rien pour une valeur ou un numéro invalide", () => {
    for (const [a, b] of [[n, "non"], [n, null], [n, "OUI"], ["pas-un-numero", "oui"], [null, "oui"], [`${n}'--`, "oui"]] as const) expect(lireAvis(a, b)).toBeNull();
  });
});
