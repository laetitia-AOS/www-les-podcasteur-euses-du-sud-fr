// Kit partenaires côté navigateur : adresses des fichiers, liste des fichiers déposés, textes et liens de la page.
import { useQuery } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { HELLOASSO_WIDGET } from "@/lib/inscription";
import { SITE_URL } from "@/lib/seo";
import { FICHIERS_KIT, NOM_ZIP_KIT } from "../../supabase/functions/_shared/kit-partenaires";

export * from "../../supabase/functions/_shared/kit-partenaires";

export const CHEMIN_KIT = "/kit-partenaires";
export const EMAIL_KIT = "podcastsdusud@gmail.com";

export type FichierKit = { nom: string; maj: string; taille: number };

const BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/kit-partenaires`;
/** Adresse publique d'un fichier du kit ; `maj` change l'adresse à chaque remplacement, pour ne jamais montrer l'ancien. */
export const urlKit = (nom: string, maj = "", telecharger = false): string => {
  const p = new URLSearchParams();
  if (maj) p.set("v", String(Date.parse(maj) || maj));
  if (telecharger) p.set("dl", "1");
  const q = p.toString();
  return `${BASE}/${nom}${q ? `?${q}` : ""}`;
};

const propre = (x: unknown): FichierKit[] =>
  Array.isArray(x) ? x.filter((f) => f && FICHIERS_KIT.includes(f.nom)).map((f) => ({ nom: String(f.nom), maj: String(f.maj || ""), taille: Number(f.taille) || 0 })) : [];

export const CLE_KIT = ["kit-partenaires"] as const;
/** Fichiers présents dans le kit (parmi les 9 emplacements). */
export const useFichiersKit = () =>
  useQuery({
    queryKey: CLE_KIT,
    queryFn: async (): Promise<FichierKit[]> => {
      const { data, error } = await supabase.functions.invoke("kit-partenaires", { method: "GET" });
      if (error) throw error;
      return propre(data?.fichiers);
    },
  });

/** Dépôt ou remplacement par un·e admin (contrôlé par le serveur). */
export const deposerFichierKit = async (nom: string, file: File): Promise<{ ok: true } | { ok: false; erreur: string }> => {
  const body = new FormData();
  body.append("nom", nom);
  body.append("file", file);
  const { error } = await supabase.functions.invoke("kit-partenaires", { body });
  if (!error) return { ok: true };
  const corps = error instanceof FunctionsHttpError ? await error.context.json().catch(() => ({})) : {};
  return { ok: false, erreur: corps?.error || "Le fichier n'a pas pu être envoyé." };
};

/** Zip de tous les fichiers présents, construit dans le navigateur. Un emplacement vide ou illisible est simplement absent. */
export const construireZipKit = async (fichiers: FichierKit[]): Promise<{ blob: Blob; nom: string; nombre: number }> => {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  let nombre = 0;
  await Promise.all(fichiers.map(async (f) => {
    const r = await fetch(urlKit(f.nom, f.maj)).catch(() => null);
    if (!r?.ok) return;
    zip.file(f.nom, await r.arrayBuffer());
    nombre += 1;
  }));
  if (!nombre) throw new Error("Aucun fichier à télécharger pour le moment.");
  return { blob: await zip.generateAsync({ type: "blob" }), nom: NOM_ZIP_KIT, nombre };
};

export const telechargerBlob = (blob: Blob, nom: string) => {
  const u = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = u;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30_000);
};

/** Couleurs du logo (différentes des couleurs du site). */
export const COULEURS_KIT = [
  { nom: "Bleu", hex: "#1432A2", clair: false },
  { nom: "Jaune", hex: "#F7CE64", clair: true },
  { nom: "Orange", hex: "#E9963A", clair: true },
] as const;

export const TEXTES_KIT = [
  { id: "ligne", titre: "Une ligne", paragraphes: ["Les Podcasteur·euses du Sud fédèrent les créateurs et créatrices sonores de la Région Sud."] },
  { id: "courte", titre: "Version courte", paragraphes: ["Les Podcasteur·euses du Sud est une association qui fédère les créateurs et créatrices de podcasts et de création sonore en Région Sud. Elle rend leur travail visible grâce à un annuaire en ligne, des ateliers d'écoute à Marseille et à Nice, une lettre mensuelle, L'Onde du Sud, et des partenariats avec les acteurs du territoire."] },
  { id: "longue", titre: "Version longue", paragraphes: [
    "Les Podcasteur·euses du Sud est une association qui rassemble les créateurs et créatrices de podcasts et de création sonore de la Région Sud. Sa conviction : le podcast est l'outil, la création sonore est la matière.",
    "L'association agit sur trois plans. Elle rend visible la production régionale grâce à un annuaire en ligne des podcasts et de leurs équipes. Elle crée des occasions de se rencontrer et d'écouter ensemble, avec des ateliers d'écoute à Marseille et à Nice. Elle relaie l'actualité de la filière (appels à projets, événements, ressources) dans sa lettre mensuelle, L'Onde du Sud.",
    "Elle travaille avec les structures du territoire, comme la radio Maritima, qui met chaque mois à l'antenne des podcasts de ses membres, pour ouvrir aux créateurs et créatrices de nouveaux espaces de diffusion. L'adhésion est ouverte à toutes et tous, à partir de 1 €.",
  ] },
] as const;

export const MENTION_KIT = "En partenariat avec Les Podcasteur·euses du Sud";

export const LINKEDIN_PDS = "https://www.linkedin.com/company/les-podcasteur-euses-du-sud/";
export const INSTAGRAM_PDS = "https://www.instagram.com/les_podcasteur.euses_du_sud/";

export const LIENS_KIT = [
  { nom: "Site", affiche: SITE_URL.replace("https://", ""), url: SITE_URL },
  { nom: "LinkedIn", affiche: "linkedin.com/company/les-podcasteur-euses-du-sud", url: LINKEDIN_PDS },
  { nom: "Instagram", affiche: "@les_podcasteur.euses_du_sud", url: INSTAGRAM_PDS },
  { nom: "L'Onde du Sud", affiche: `${SITE_URL.replace("https://", "")}/onde`, url: `${SITE_URL}/onde` },
  { nom: "Adhésion", affiche: "Formulaire d'adhésion sur HelloAsso", url: HELLOASSO_WIDGET.split("/widget")[0] },
] as const;
