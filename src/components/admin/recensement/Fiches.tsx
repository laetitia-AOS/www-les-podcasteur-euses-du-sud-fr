import { useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { btnPrimary, btnSecondary } from "@/lib/pds";
import { regionLabel } from "@/lib/recensement";
import {
  CLE_FICHES, STATUTS_FICHE, choixOrientation, lireOrientation, useFichesVisibles, useReseauxAdmin, valeurOrientation,
  type FicheVisible, type StatutFiche,
} from "@/lib/recensementAdmin";
import { champ, dateCourte, etiquette, messageAdmin } from "./commun";

const STATUTS = Object.keys(STATUTS_FICHE) as StatutFiche[];

/** Fiches « Être visible » : rien n'est affiché sur la page publique avant « Publier ». Les coordonnées restent dans l'admin. */
const Fiches = () => {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const { data: fiches = [], isLoading, isError } = useFichesVisibles();
  const { data: reseaux = [] } = useReseauxAdmin();
  const statut = STATUTS.find((s) => s === params.get("statut")) ?? "en_attente";
  const choix = choixOrientation(reseaux);

  const maj = useMutation({
    mutationFn: async ({ f, statut: s, orientation }: { f: FicheVisible; statut: StatutFiche; orientation: string }) => {
      const o = lireOrientation(orientation);
      const { error } = await supabase.rpc("recensement_admin_fiche", { _id: f.id, _statut: s, _orientation: o.orientation, _reseau: o.reseau });
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: CLE_FICHES });
      qc.invalidateQueries({ queryKey: ["recensement", "visibles"] });
      toast.success(v.statut !== v.f.statut
        ? v.statut === "publie" ? "Fiche publiée sur la page du recensement" : v.statut === "refuse" ? "Fiche refusée" : "Fiche remise en attente"
        : "Orientation mise à jour");
    },
    onError: (e: { code?: string; message?: string }) => toast.error(messageAdmin(e, "Modification impossible. Réessaie.")),
  });

  const liste = fiches.filter((f) => f.statut === statut);
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filtrer les fiches par statut">
        {STATUTS.map((s) => (
          <button
            key={s} type="button" aria-pressed={s === statut}
            onClick={() => setParams((p) => { const n = new URLSearchParams(p); n.set("statut", s); return n; })}
            className={`min-h-[40px] px-4 text-sm font-bold border-2 border-encre focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${s === statut ? "bg-encre text-surface" : "bg-transparent hover:bg-muted"}`}
          >
            {STATUTS_FICHE[s]} <span className="font-mono font-normal">({fiches.filter((f) => f.statut === s).length})</span>
          </button>
        ))}
      </div>

      {isLoading && <Loader2 className="w-6 h-6 animate-spin motion-reduce:animate-none text-primary" aria-label="Chargement" />}
      {isError && <p role="alert">Les fiches n'ont pas pu être chargées. Recharge la page.</p>}
      {!isLoading && !isError && liste.length === 0 && (
        <p className="text-muted-foreground">{statut === "en_attente" ? "Aucune fiche en attente." : statut === "publie" ? "Aucune fiche publiée pour l'instant." : "Aucune fiche refusée."}</p>
      )}

      <ul className="border-t-2 border-encre divide-y divide-filet">
        {liste.map((f) => (
          <li key={f.id} className="py-5 grid gap-4 lg:grid-cols-[1fr_260px_auto] lg:items-start">
            <div className="min-w-0">
              <p className="font-bold text-lg leading-tight">{f.nom_podcast}</p>
              <a href={f.lien_ecoute} target="_blank" rel="noopener noreferrer nofollow" className="text-sm inline-flex items-center gap-1 underline underline-offset-4 break-all">
                {f.lien_ecoute} <ExternalLink className="w-3 h-3 shrink-0" aria-hidden />
              </a>
              <p className="text-sm mt-2">{f.nom} · {regionLabel(f.region) || f.region}</p>
              <p className="text-sm text-muted-foreground break-all">
                <a href={`mailto:${f.email}`} className="underline underline-offset-4">{f.email}</a>
                {f.telephone ? ` · ${f.telephone}` : ""} · reçue le {dateCourte(f.created_at)}
              </p>
            </div>
            <div>
              <label htmlFor={`orient-${f.id}`} className={etiquette}>Orientation</label>
              <select
                id={`orient-${f.id}`} className={champ} value={valeurOrientation(f)} disabled={maj.isPending}
                onChange={(e) => maj.mutate({ f, statut: f.statut, orientation: e.target.value })}
              >
                {!choix.some((c) => c.v === valeurOrientation(f)) && <option value={valeurOrientation(f)}>{f.reseau_oriente || "—"}</option>}
                {choix.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
              </select>
              <p className="text-xs text-muted-foreground mt-1">Calculée d'après la région, modifiable.</p>
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              {f.statut !== "publie" && (
                <button type="button" className={btnPrimary} disabled={maj.isPending} onClick={() => maj.mutate({ f, statut: "publie", orientation: valeurOrientation(f) })} aria-label={`Publier ${f.nom_podcast}`}>Publier</button>
              )}
              {f.statut !== "refuse" && (
                <button type="button" className={btnSecondary} disabled={maj.isPending} onClick={() => maj.mutate({ f, statut: "refuse", orientation: valeurOrientation(f) })} aria-label={`${f.statut === "publie" ? "Retirer" : "Refuser"} ${f.nom_podcast}`}>
                  {f.statut === "publie" ? "Retirer du site" : "Refuser"}
                </button>
              )}
              {f.statut === "refuse" && (
                <button type="button" className={btnSecondary} disabled={maj.isPending} onClick={() => maj.mutate({ f, statut: "en_attente", orientation: valeurOrientation(f) })} aria-label={`Remettre ${f.nom_podcast} en attente`}>Remettre en attente</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Fiches;
