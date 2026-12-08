import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/components/admin/AdminLayout";
import { btnSecondary } from "@/lib/pds";
import { PAGES } from "@/lib/seo";
import { CLE_KIT, VERSIONS_KIT, deposerFichierKit, mimeKit, urlKit, useFichiersKit } from "@/lib/kitPartenaires";

const FOND = { clair: "bg-white", sombre: "bg-encre", aucun: "bg-background" } as const;

/** Admin → Kit partenaires : une ligne par emplacement, aperçu et dépôt. Le serveur contrôle chaque fichier. */
const AdminKitPartenaires = () => {
  const qc = useQueryClient();
  const { data: fichiers = [], isLoading, isError } = useFichiersKit();
  const [envoi, setEnvoi] = useState<string | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  const cible = useRef<string>("");

  const choisir = (nom: string) => {
    cible.current = nom;
    if (!champ.current) return;
    champ.current.accept = mimeKit(nom) === "image/png" ? "image/png,.png" : "image/svg+xml,.svg";
    champ.current.value = "";
    champ.current.click();
  };
  const deposer = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const nom = cible.current;
    if (!file || !nom) return;
    setEnvoi(nom);
    const r = await deposerFichierKit(nom, file);
    setEnvoi(null);
    if (r.ok === false) { toast.error(r.erreur); return; }
    toast.success(`${nom} est en ligne dans le kit.`);
    qc.invalidateQueries({ queryKey: CLE_KIT });
  };

  return (
    <AdminLayout
      titre="Kit partenaires"
      description={<>Les logos proposés sur la page <Link to={PAGES.kitPartenaires} className="underline underline-offset-4">Kit partenaires</Link>. PNG ou SVG, 2 Mo au maximum par fichier.</>}
    >
      <input ref={champ} type="file" className="hidden" onChange={deposer} aria-hidden tabIndex={-1} />
      {isLoading && <p className="text-muted-foreground">Chargement…</p>}
      {isError && <p>La liste des fichiers n'a pas pu être chargée. Rechargez la page.</p>}
      {!isLoading && !isError && (
        <ul className="border-t-2 border-encre divide-y divide-filet border-b border-filet">
          {VERSIONS_KIT.flatMap((v) => v.formats.map((format) => {
            const nom = `${v.id}.${format}`;
            const f = fichiers.find((x) => x.nom === nom);
            return (
              <li key={nom} className="py-4 flex flex-wrap items-center gap-4">
                <div className={`${FOND[v.fond]} border-2 border-encre w-36 h-24 shrink-0 flex items-center justify-center p-3`}>
                  {f
                    ? <img src={urlKit(nom, f.maj)} alt={`Aperçu de ${nom}`} className="max-w-full max-h-full object-contain" />
                    : <span className={`font-mono text-xs ${v.fond === "sombre" ? "text-surface" : "text-muted-foreground"}`}>Vide</span>}
                </div>
                <div className="flex-1 min-w-[12rem]">
                  <p className="font-mono text-sm break-all">{nom}</p>
                  <p className="font-bold">{v.titre}</p>
                  <p className="text-sm text-muted-foreground">{f ? `En ligne · ${Math.max(1, Math.round(f.taille / 1024))} Ko` : "Pas encore déposé"}</p>
                </div>
                <button type="button" onClick={() => choisir(nom)} disabled={envoi !== null} className={btnSecondary} aria-label={`${f ? "Remplacer" : "Déposer"} ${nom}`}>
                  {envoi === nom ? <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Upload className="w-4 h-4" aria-hidden />}
                  {f ? "Remplacer" : "Déposer"}
                </button>
              </li>
            );
          }))}
        </ul>
      )}
    </AdminLayout>
  );
};

export default AdminKitPartenaires;
