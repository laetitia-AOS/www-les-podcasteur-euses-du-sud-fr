import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ETAPES, REGIONS, TOUTES, departementsDe, lienPartage, messagePartage, nettoyerEmail, nettoyerLien, nettoyerReponse,
  nettoyerResultats, nettoyerTexte, nettoyerVisible, relaisPropre,
} from "../../supabase/functions/_shared/recensement";

const base = { roles: ["auteur"], region: "bretagne" };
const visible = { nom: "Camille Essai", nom_podcast: "Podcast fictif", lien_ecoute: "https://exemple.test/podcast", region: "corse", email: "camille@exemple.test", consentement: true };

describe("recensement : le questionnaire", () => {
  it("compte 6 étapes et 23 questions avec le département", () => {
    expect(ETAPES).toHaveLength(6);
    expect(TOUTES).toHaveLength(22); // Q1 à Q23 sans Q6 (département), dessiné à part
    expect(REGIONS).toHaveLength(26);
    expect(REGIONS.filter((r) => r.groupe === "metropole")).toHaveLength(13);
    expect(REGIONS.flatMap((r) => r.deps ?? [])).toHaveLength(96);
  });

  it("seules Q1 et Q5 sont obligatoires", () => {
    expect(TOUTES.filter((q) => q.requis).map((q) => q.n)).toEqual(["Q1", "Q5"]);
    expect(nettoyerReponse(base).ok).toBe(true);
    expect(nettoyerReponse({ region: "bretagne" }).ok).toBe(false);
    expect(nettoyerReponse({ roles: [], region: "bretagne" }).ok).toBe(false);
    expect(nettoyerReponse({ roles: ["auteur"] }).ok).toBe(false);
  });

  it("refuse toute valeur hors des choix prévus", () => {
    expect(nettoyerReponse({ ...base, age: "99" }).ok).toBe(false);
    expect(nettoyerReponse({ ...base, roles: ["auteur", "<script>"] }).ok).toBe(false);
    expect(nettoyerReponse({ ...base, region: "atlantide" }).ok).toBe(false);
    expect(nettoyerReponse({ ...base, genres: "interview" }).ok).toBe(false);
    expect(nettoyerReponse("x").ok).toBe(false);
  });

  it("limite les besoins à 3 choix", () => {
    expect(nettoyerReponse({ ...base, besoins: ["financement", "formation", "studio"] }).ok).toBe(true);
    expect(nettoyerReponse({ ...base, besoins: ["financement", "formation", "studio", "tarifs"] }).ok).toBe(false);
  });

  it("n'accepte un département que dans la région choisie, et aucun pour Monaco ou l'étranger", () => {
    expect(nettoyerReponse({ ...base, departement: "35" }).ok).toBe(true);
    expect(nettoyerReponse({ ...base, departement: "13" }).ok).toBe(false);
    expect(departementsDe("monaco")).toHaveLength(0);
    expect(departementsDe("etranger")).toHaveLength(0);
    expect(nettoyerReponse({ roles: ["auteur"], region: "monaco", departement: "06" }).ok).toBe(false);
  });

  it("ne garde Q21 que si une aide a été demandée, et le nom du réseau que si la réponse est oui", () => {
    const r1 = nettoyerReponse({ ...base, aide_publique: "jamais", aide_aupres: ["drac"], reseau_membre: "non", reseau_nom: "Un réseau" });
    expect(r1.ok && r1.donnees.aide_aupres).toEqual([]);
    expect(r1.ok && r1.donnees.reseau_nom).toBeNull();
    const r2 = nettoyerReponse({ ...base, aide_publique: "obtenue", aide_aupres: ["drac", "drac"], reseau_membre: "oui", reseau_nom: "  Un   réseau " });
    expect(r2.ok && r2.donnees.aide_aupres).toEqual(["drac"]);
    expect(r2.ok && r2.donnees.reseau_nom).toBe("Un réseau");
  });

  it("nettoie les textes libres et les borne à leur longueur maximale", () => {
    expect(nettoyerTexte("<b>Salut</b>\u0000 toi", 100)).toBe("b Salut /b toi");
    const r = nettoyerReponse({ ...base, commentaire: "a".repeat(1500) });
    expect(r.ok && (r.donnees.commentaire as string).length).toBe(1000);
    // Aucune donnée d'identité ne passe, même envoyée
    const r2 = nettoyerReponse({ ...base, email: "x@exemple.test", ip: "1.2.3.4", user_agent: "x" });
    expect(r2.ok && Object.keys(r2.donnees)).not.toContain("email");
    expect(r2.ok && Object.keys(r2.donnees)).not.toContain("ip");
  });
});

describe("recensement : formulaires de fin", () => {
  it("vérifie e-mails et liens (http ou https seulement)", () => {
    expect(nettoyerEmail(" Camille@Exemple.TEST ")).toBe("camille@exemple.test");
    expect(nettoyerEmail("camille@exemple")).toBeNull();
    expect(nettoyerEmail("a b@exemple.test")).toBeNull();
    expect(nettoyerLien("https://exemple.test/a?b=1")).toBe("https://exemple.test/a?b=1");
    expect(nettoyerLien("javascript:alert(1)")).toBeNull();
    expect(nettoyerLien("ftp://exemple.test")).toBeNull();
    expect(nettoyerLien('https://exemple.test/"onload=x')).toBeNull();
    expect(nettoyerLien("exemple.test")).toBeNull();
  });

  it("« Être visible » : accord obligatoire, téléphone facultatif", () => {
    expect(nettoyerVisible(visible).ok).toBe(true);
    expect(nettoyerVisible({ ...visible, consentement: false }).ok).toBe(false);
    expect(nettoyerVisible({ ...visible, consentement: "true" }).ok).toBe(false);
    expect(nettoyerVisible({ ...visible, email: "" }).ok).toBe(false);
    expect(nettoyerVisible({ ...visible, lien_ecoute: "javascript:alert(1)" }).ok).toBe(false);
    expect(nettoyerVisible({ ...visible, region: "ailleurs" }).ok).toBe(false);
    expect(nettoyerVisible({ ...visible, telephone: "06 00 00 00 00" }).ok).toBe(true);
    expect(nettoyerVisible({ ...visible, telephone: "abc" }).ok).toBe(false);
  });

  it("« Recevoir les résultats » : e-mail valide et accord", () => {
    expect(nettoyerResultats({ email: "camille@exemple.test", consentement: true }).ok).toBe(true);
    expect(nettoyerResultats({ email: "camille@exemple.test" }).ok).toBe(false);
    expect(nettoyerResultats({ email: "non", consentement: true }).ok).toBe(false);
  });
});

describe("recensement : partage et réseau relais", () => {
  it("garde le même réseau dans le lien partagé, vers /recensement", () => {
    expect(lienPartage("test")).toBe("https://www.les-podcasteur-euses-du-sud.fr/recensement?reseau=test");
    expect(lienPartage(null)).toBe("https://www.les-podcasteur-euses-du-sud.fr/recensement");
    expect(messagePartage("test")).toContain("Tu peux le faire et le passer à ton tour ? https://www.les-podcasteur-euses-du-sud.fr/recensement?reseau=test");
  });
  it("écarte un paramètre ?reseau= mal formé", () => {
    expect(relaisPropre("PodOuest")).toBe("podouest");
    expect(relaisPropre("a b")).toBeNull();
    expect(relaisPropre("<script>")).toBeNull();
    expect(relaisPropre("")).toBeNull();
    expect(lienPartage("x&y=1")).toBe("https://www.les-podcasteur-euses-du-sud.fr/recensement");
  });
});

describe("recensement : la base applique les mêmes listes que le site", () => {
  const dossier = "drizzle/migrations";
  const sql = readFileSync(`${dossier}/${readdirSync(dossier).find((f) => f.endsWith("_recensement_donnees.sql"))}`, "utf8");
  const arr = (xs: readonly string[]) => `ARRAY[${xs.map((x) => `'${x}'`).join(",")}]`;

  it("une contrainte par question, avec exactement les mêmes choix", () => {
    for (const q of TOUTES) {
      const codes = arr(q.choix.map((c) => c.v));
      const attendu = q.type === "un"
        ? `CONSTRAINT recensement_reponses_${q.col}_ok CHECK (${q.col} = ANY (${codes}))`
        : `CONSTRAINT recensement_reponses_${q.col}_ok CHECK (${q.col} <@ ${codes}::text[] AND cardinality(${q.col}) BETWEEN ${q.requis ? 1 : 0} AND ${q.max ?? q.choix.length})`;
      expect(sql, q.n).toContain(attendu);
    }
  });
  it("les mêmes départements par région", () => {
    for (const r of REGIONS.filter((x) => x.deps)) {
      expect(sql, r.v).toContain(`WHEN '${r.v}' THEN _departement = ANY (${arr(r.deps!.map((d) => d[0]))})`);
    }
  });
  it("aucune colonne d'identité dans les réponses", () => {
    const table = sql.slice(sql.indexOf("CREATE TABLE public.recensement_reponses"), sql.indexOf("CREATE INDEX recensement_reponses_region_idx"));
    expect(table).not.toMatch(/email|ip\b|user_id|user_agent|telephone|empreinte/i);
    expect(table).toContain("created_at date");
  });
});
