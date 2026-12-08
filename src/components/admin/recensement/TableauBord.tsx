import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { ETAPES, REGIONS, regionLabel } from "@/lib/recensement";
import { AVERTISSEMENT_SEUIL, lignesCompte, lignesJours, lignesQuestion, nomReseauRelais, useBilan, useReseauxAdmin } from "@/lib/recensementAdmin";
import { Barres, OptionsRegions, champ, etiquette, titreBloc } from "./commun";

/** Tableau de bord : total, décomptes simples, puis chaque question. Les filtres vivent dans l'adresse. */
const TableauBord = () => {
  const [params, setParams] = useSearchParams();
  const { data: reseaux = [] } = useReseauxAdmin();
  const region = REGIONS.some((r) => r.v === params.get("region")) ? (params.get("region") as string) : "";
  const reseau = /^[a-z0-9][a-z0-9-]{0,59}$/.test(params.get("reseau") || "") ? (params.get("reseau") as string) : "";
  const { data: b, isLoading, isError } = useBilan(region, reseau);
  const filtrer = (cle: "region" | "reseau", v: string) =>
    setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(cle, v); else n.delete(cle); return n; });

  return (
    <div className="space-y-10">
      <div className="grid sm:grid-cols-2 gap-4 max-w-2xl">
        <div>
          <label htmlFor="tb-region" className={etiquette}>Région</label>
          <select id="tb-region" value={region} onChange={(e) => filtrer("region", e.target.value)} className={champ}>
            <option value="">Toutes les régions</option>
            <OptionsRegions />
          </select>
        </div>
        <div>
          <label htmlFor="tb-reseau" className={etiquette}>Réseau relais</label>
          <select id="tb-reseau" value={reseau} onChange={(e) => filtrer("reseau", e.target.value)} className={champ}>
            <option value="">Tous les liens</option>
            <option value="direct">Lien direct (sans réseau)</option>
            {reseaux.filter((r) => r.statut !== "refuse").map((r) => <option key={r.slug} value={r.slug}>{r.nom}</option>)}
          </select>
        </div>
      </div>

      {isLoading && <Loader2 className="w-6 h-6 animate-spin motion-reduce:animate-none text-primary" aria-label="Chargement" />}
      {isError && <p role="alert">Les chiffres n'ont pas pu être chargés. Recharge la page.</p>}

      {b && (
        <>
          <div className="border-2 border-encre bg-surface p-5 sm:p-6 flex flex-wrap items-end gap-x-10 gap-y-3">
            <p>
              <span className="block font-display font-black text-6xl leading-none">{b.total.toLocaleString("fr-FR")}</span>
              <span className={`${etiquette} !mb-0 mt-2`}>réponse{b.total > 1 ? "s" : ""}{region || reseau ? " avec ces filtres" : " au total"}</span>
            </p>
            <p className="text-sm text-muted-foreground max-w-[52ch]">
              Ici, tout est visible. Un chiffre détaillé qui repose sur moins de 5 réponses porte la mention « {AVERTISSEMENT_SEUIL} » : il ne doit apparaître dans aucun document public.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            <section aria-labelledby="tb-regions">
              <h2 id="tb-regions" className={`${titreBloc} mb-3`}>Par région</h2>
              <Barres titre="Réponses par région" lignes={lignesCompte(b.regions, regionLabel, b.total)} />
            </section>
            <section aria-labelledby="tb-reseaux">
              <h2 id="tb-reseaux" className={`${titreBloc} mb-3`}>Par réseau relais</h2>
              <Barres titre="Réponses par réseau relais" lignes={lignesCompte(b.reseaux, (k) => nomReseauRelais(k, reseaux), b.total)} />
            </section>
            <section aria-labelledby="tb-jours">
              <h2 id="tb-jours" className={`${titreBloc} mb-3`}>Par jour</h2>
              <Barres titre="Réponses par jour" lignes={lignesJours(b)} />
            </section>
          </div>

          {ETAPES.map((e, i) => {
            const questions = e.questions.filter((q) => q.col !== "region");
            return (
              <section key={e.titre} aria-labelledby={`tb-etape-${i}`} className="border-t-2 border-encre pt-6">
                <h2 id={`tb-etape-${i}`} className="font-display font-black text-2xl mb-5">{e.titre}</h2>
                <div className="grid lg:grid-cols-2 gap-x-10 gap-y-8">
                  {questions.map((q) => {
                    const { repondants, lignes } = lignesQuestion(q, b);
                    return (
                      <div key={q.col}>
                        <h3 className="font-bold leading-snug"><span className="font-mono text-xs text-primary mr-2">{q.n}</span>{q.titre}</h3>
                        <p className="text-sm text-muted-foreground mb-2">
                          {repondants} personne{repondants > 1 ? "s ont" : " a"} répondu{q.type === "plusieurs" ? " · plusieurs choix possibles" : ""}
                        </p>
                        <Barres titre={`${q.n} – ${q.titre}`} lignes={lignes} />
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          <section aria-labelledby="tb-cites" className="border-t-2 border-encre pt-6">
            <h2 id="tb-cites" className="font-display font-black text-2xl mb-2">Réseaux cités à la question 23</h2>
            <p className="text-sm text-muted-foreground mb-3">Noms écrits librement par les personnes qui disent faire partie d'un réseau ou d'un collectif.</p>
            {Object.keys(b.reseaux_cites).length === 0
              ? <p className="text-sm text-muted-foreground">Aucun réseau cité pour l'instant.</p>
              : (
                <ul className="flex flex-wrap gap-2">
                  {Object.entries(b.reseaux_cites).sort(([, a], [, z]) => z - a).map(([nom, n]) => (
                    <li key={nom} className="border border-encre bg-surface px-2 py-1 text-sm">{nom} <span className="font-mono font-bold">× {n}</span></li>
                  ))}
                </ul>
              )}
            <p className="text-sm mt-4"><span className="font-mono font-bold">{b.commentaires}</span> commentaire{b.commentaires > 1 ? "s" : ""} libre{b.commentaires > 1 ? "s" : ""} : à lire dans l'export des réponses.</p>
          </section>
        </>
      )}
    </div>
  );
};

export default TableauBord;
