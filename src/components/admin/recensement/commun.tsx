import { AVERTISSEMENT_SEUIL, type LigneChiffre } from "@/lib/recensementAdmin";
import { GROUPES_REGIONS, REGIONS } from "@/lib/recensement";

export const champ =
  "h-11 w-full border-2 border-encre bg-surface px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
export const etiquette = "block font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1.5";
export const pastille = "font-mono text-[11px] uppercase tracking-wider border border-encre px-1.5 py-0.5 whitespace-nowrap";
export const titreBloc = "font-display font-black text-xl";

export const messageAdmin = (e: { code?: string; message?: string } | null | undefined, repli: string): string =>
  e?.code === "P0001" && e.message ? e.message : e?.code === "42501" ? "Action réservée aux admins." : repli;

export const dateCourte = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
export const dateHeure = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Liste des régions, rangée comme dans le questionnaire (métropole, Outre-mer, ailleurs). */
export const OptionsRegions = () => (
  <>
    {GROUPES_REGIONS.map((g) => (
      <optgroup key={g.groupe} label={g.l}>
        {REGIONS.filter((r) => r.groupe === g.groupe).map((r) => <option key={r.v} value={r.v}>{r.l}</option>)}
      </optgroup>
    ))}
  </>
);

/** Tableau de chiffres avec une barre par ligne. L'avertissement « Moins de 5 réponses » s'affiche sur chaque ligne concernée. */
export const Barres = ({ titre, lignes, vide = "Aucune réponse pour l'instant." }: { titre: string; lignes: LigneChiffre[]; vide?: string }) => {
  const max = Math.max(0, ...lignes.map((l) => l.n));
  if (lignes.length === 0) return <p className="text-sm text-muted-foreground">{vide}</p>;
  return (
    <table className="w-full text-sm border-t-2 border-encre">
      <caption className="sr-only">{titre}</caption>
      <thead className="sr-only">
        <tr><th scope="col">Choix</th><th scope="col">Réponses</th><th scope="col">Part</th></tr>
      </thead>
      <tbody>
        {lignes.map((l) => (
          <tr key={l.v} className="border-b border-filet align-top">
            <th scope="row" className="py-2 pr-3 text-left font-normal">
              {l.l}
              {l.alerte && <span className="block mt-0.5 font-mono text-[11px] uppercase tracking-wide font-bold text-destructive">{AVERTISSEMENT_SEUIL}</span>}
            </th>
            <td className="py-2 pr-3 w-12 text-right font-mono font-bold">{l.n}</td>
            <td className="py-2 pr-3 w-14 text-right font-mono text-muted-foreground whitespace-nowrap">{l.part} %</td>
            <td className="py-2 w-[28%] min-w-[72px]" aria-hidden>
              <div className="h-3 mt-1 bg-muted">
                <div className={`h-3 ${l.alerte ? "bg-accent" : "bg-primary"}`} style={{ width: `${max ? (l.n / max) * 100 : 0}%` }} />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
