import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { btnPrimary } from "@/lib/pds";
import {
  CLE_JOURNAL, TYPES_EXPORT, aLienDiffusion, exporter, filtresLisibles, nomFichierExport, regionsDuTerritoire, telechargerCsv,
  useJournalExports, useReseauxAdmin, type TypeExport,
} from "@/lib/recensementAdmin";
import { OptionsRegions, champ, dateHeure, etiquette, messageAdmin, titreBloc } from "./commun";

const carte = "border-2 border-encre bg-surface p-5 flex flex-col gap-4";

/** Exports tableur. Chaque export passe par le serveur, qui l'inscrit au journal avant de donner les lignes. */
const Exports = () => {
  const qc = useQueryClient();
  const { data: reseaux = [] } = useReseauxAdmin();
  const { data: journal = [], isLoading } = useJournalExports();
  const [territoire, setTerritoire] = useState("");
  const [relais, setRelais] = useState("");
  const [territoireFiches, setTerritoireFiches] = useState("");
  const [enCours, setEnCours] = useState<TypeExport | null>(null);
  const partenaires = reseaux.filter(aLienDiffusion);

  const lancer = async (type: TypeExport, zone: string, reseau: string) => {
    setEnCours(type);
    try {
      const { csv, lignes } = await exporter(type, regionsDuTerritoire(zone, reseaux), reseau, reseaux);
      telechargerCsv(nomFichierExport(type), csv);
      toast.success(`${lignes} ligne${lignes > 1 ? "s" : ""} exportée${lignes > 1 ? "s" : ""}. L'export est noté au journal.`);
    } catch (e) {
      toast.error(messageAdmin(e as { code?: string; message?: string }, "L'export n'a pas pu être fait. Réessaie."));
    }
    setEnCours(null);
    qc.invalidateQueries({ queryKey: CLE_JOURNAL });
  };

  const Territoires = () => (
    <>
      {partenaires.length > 0 && (
        <optgroup label="Territoire d'un réseau">
          {partenaires.filter((r) => r.portee !== "nationale").map((r) => <option key={r.slug} value={`reseau:${r.slug}`}>Territoire de {r.nom}</option>)}
        </optgroup>
      )}
      <OptionsRegions />
    </>
  );
  const bouton = (type: TypeExport, zone: string, reseau: string, inactif = false) => (
    <button type="button" className={`${btnPrimary} self-start mt-auto`} disabled={enCours !== null || inactif} onClick={() => lancer(type, zone, reseau)}>
      {enCours === type ? <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Download className="w-4 h-4" aria-hidden />}
      Exporter (CSV)
    </button>
  );

  return (
    <div className="space-y-10">
      <div className="grid lg:grid-cols-3 gap-5">
        <section className={carte} aria-labelledby="ex-reponses">
          <h2 id="ex-reponses" className={titreBloc}>{TYPES_EXPORT.reponses}</h2>
          <p className="text-sm text-muted-foreground">Une ligne par réponse, sans aucune donnée sur la personne. Les commentaires libres y figurent.</p>
          <div>
            <label htmlFor="ex-territoire" className={etiquette}>Territoire</label>
            <select id="ex-territoire" value={territoire} onChange={(e) => setTerritoire(e.target.value)} className={champ}>
              <option value="">Tous les territoires</option>
              <Territoires />
            </select>
          </div>
          <div>
            <label htmlFor="ex-relais" className={etiquette}>Réseau relais</label>
            <select id="ex-relais" value={relais} onChange={(e) => setRelais(e.target.value)} className={champ}>
              <option value="">Tous les liens</option>
              <option value="direct">Lien direct (sans réseau)</option>
              {reseaux.filter((r) => r.statut !== "refuse").map((r) => <option key={r.slug} value={r.slug}>{r.nom}</option>)}
            </select>
          </div>
          {bouton("reponses", territoire, relais)}
        </section>

        <section className={carte} aria-labelledby="ex-visibles">
          <h2 id="ex-visibles" className={titreBloc}>{TYPES_EXPORT.visibles}</h2>
          <p className="text-sm text-muted-foreground">Noms et coordonnées des personnes d'un territoire, à transmettre au réseau partenaire de ce territoire seulement. Les fiches refusées n'y sont pas.</p>
          <div>
            <label htmlFor="ex-territoire-fiches" className={etiquette}>Territoire (obligatoire)</label>
            <select id="ex-territoire-fiches" value={territoireFiches} onChange={(e) => setTerritoireFiches(e.target.value)} className={champ}>
              <option value="">Choisir un territoire</option>
              <Territoires />
            </select>
          </div>
          {bouton("visibles", territoireFiches, "", !territoireFiches)}
        </section>

        <section className={carte} aria-labelledby="ex-emails">
          <h2 id="ex-emails" className={titreBloc}>{TYPES_EXPORT.emails}</h2>
          <p className="text-sm text-muted-foreground">Adresses des personnes qui ont demandé à recevoir les résultats. À n'utiliser que pour cet envoi.</p>
          {bouton("emails", "", "")}
        </section>
      </div>

      <section aria-labelledby="ex-journal">
        <h2 id="ex-journal" className={`${titreBloc} mb-1`}>Journal des exports</h2>
        <p className="text-sm text-muted-foreground mb-3">Qui a exporté quoi, et quand. Ce journal ne peut pas être modifié.</p>
        {isLoading ? <Loader2 className="w-6 h-6 animate-spin motion-reduce:animate-none text-primary" aria-label="Chargement" />
          : journal.length === 0 ? <p className="text-muted-foreground">Aucun export pour l'instant.</p>
          : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-t-2 border-encre min-w-[640px]">
                <thead>
                  <tr className="text-left font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                    <th scope="col" className="py-2 pr-4 font-normal">Quand</th>
                    <th scope="col" className="py-2 pr-4 font-normal">Qui</th>
                    <th scope="col" className="py-2 pr-4 font-normal">Quoi</th>
                    <th scope="col" className="py-2 pr-4 font-normal">Filtres</th>
                    <th scope="col" className="py-2 font-normal text-right">Lignes</th>
                  </tr>
                </thead>
                <tbody>
                  {journal.map((l) => (
                    <tr key={l.id} className="border-t border-filet align-top">
                      <td className="py-2 pr-4 whitespace-nowrap">{dateHeure(l.created_at)}</td>
                      <td className="py-2 pr-4 break-all">{l.admin_email || "—"}</td>
                      <td className="py-2 pr-4">{TYPES_EXPORT[l.type] || l.type}</td>
                      <td className="py-2 pr-4">{filtresLisibles(l.filtres, reseaux)}</td>
                      <td className="py-2 text-right font-mono">{l.lignes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>
    </div>
  );
};

export default Exports;
