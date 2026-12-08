import { CARTE_HAUTEUR, CARTE_LARGEUR, CARTE_REGIONS } from "./carteFrance";
import { NIVEAUX_CARTE, PHRASE_CARTE, REGIONS, lignesTableau, maxCarte, niveauCarte, texteReponses, type Compteurs } from "@/lib/recensement";

/** Teintes de la carte : blanc sans réponse, puis le bleu du site de plus en plus dense. */
const TEINTES = ["hsl(var(--pds-surface))", "hsl(var(--pds-bleu) / 0.22)", "hsl(var(--pds-bleu) / 0.48)", "hsl(var(--pds-bleu) / 0.74)", "hsl(var(--pds-bleu))"];
const CLAIR = (niveau: number) => niveau >= 3;

const METROPOLE = REGIONS.filter((r) => r.groupe === "metropole");
const OUTREMER = REGIONS.filter((r) => r.groupe === "outremer");

/** Bornes de chaque palier, pour la légende (« 1 à 3 », « 4 à 6 »…). */
const paliers = (max: number): string[] => {
  const out: string[] = [];
  let debut = 1;
  for (let i = 1; i <= NIVEAUX_CARTE; i++) {
    const fin = Math.floor((i * max) / NIVEAUX_CARTE);
    if (fin >= debut) { out[i] = fin === debut ? `${debut}` : `${debut} à ${fin}`; debut = fin + 1; }
  }
  return out;
};

export type Visee = { actif: string | null; setActif: (v: string | null) => void };
type Props = Visee & { compteurs: Compteurs };

const viser = (setActif: Visee["setActif"]) => (v: string) => ({
  onMouseEnter: () => setActif(v),
  onFocus: () => setActif(v),
  onClick: () => setActif(v),
});

/**
 * Carte du recensement, en deux morceaux qui partagent la zone visée (`actif`) :
 * `CarteMetropole` (13 régions, en haut de page) puis `CarteDetail` (un encart par territoire d'Outre-mer et le tableau « Région – réponses »).
 * Le chiffre d'une zone s'affiche au survol, au toucher et au clavier ; le tableau donne les mêmes chiffres en texte.
 */
export const CarteMetropole = ({ compteurs, actif, setActif }: Props) => {
  const max = maxCarte(compteurs);
  const n = (v: string) => compteurs.regions[v] || 0;
  const region = REGIONS.find((r) => r.v === actif);
  const bornes = paliers(max);
  const vise = viser(setActif);
  return (
    <div>
      <p role="status" className="border-2 border-encre bg-surface px-4 py-3 min-h-[56px] flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {region ? (
          <>
            <span className="font-bold text-[17px]">{region.l}</span>
            <span className="font-mono text-[15px]">{texteReponses(n(region.v))}</span>
          </>
        ) : (
          <span className="text-[15px] text-muted-foreground">Survole ou touche une région pour voir son nombre de réponses.</span>
        )}
      </p>
      <svg
        viewBox={`0 0 ${CARTE_LARGEUR} ${CARTE_HAUTEUR}`}
        className="mt-4 w-full h-auto max-h-[520px] lg:max-h-[max(360px,min(600px,calc(100vh-290px)))] select-none"
        role="group"
        aria-label="Carte des réponses par région de France métropolitaine"
        onMouseLeave={() => setActif(null)}
      >
        {METROPOLE.map((r) => {
          const trace = CARTE_REGIONS[r.v];
          if (!trace) return null;
          const niveau = niveauCarte(n(r.v), max);
          return (
            <path
              key={r.v}
              d={trace.d}
              tabIndex={0}
              role="img"
              aria-label={`${r.l} : ${texteReponses(n(r.v))}`}
              fill={TEINTES[niveau]}
              stroke="hsl(var(--pds-encre))"
              strokeWidth={actif === r.v ? 3.5 : 1.5}
              strokeLinejoin="round"
              className="cursor-pointer focus:outline-none focus-visible:[stroke:hsl(var(--pds-orange))] focus-visible:[stroke-width:5]"
              {...vise(r.v)}
            >
              <title>{`${r.l} : ${texteReponses(n(r.v))}`}</title>
            </path>
          );
        })}
        {/* La zone visée repasse au-dessus pour que son contour reste entier */}
        {actif && CARTE_REGIONS[actif] && (
          <path d={CARTE_REGIONS[actif].d} fill="none" stroke="hsl(var(--pds-orange))" strokeWidth={4} strokeLinejoin="round" pointerEvents="none" aria-hidden />
        )}
      </svg>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 font-mono text-[13px]" aria-label="Légende de la carte">
        <li className="inline-flex items-center gap-2"><span aria-hidden className="w-5 h-5 border border-encre" style={{ backgroundColor: TEINTES[0] }} />0</li>
        {bornes.map((b, i) => b && (
          <li key={b} className="inline-flex items-center gap-2"><span aria-hidden className="w-5 h-5 border border-encre" style={{ backgroundColor: TEINTES[i] }} />{b}</li>
        ))}
      </ul>
    </div>
  );
};

export const CarteDetail = ({ compteurs, actif, setActif }: Props) => {
  const max = maxCarte(compteurs);
  const n = (v: string) => compteurs.regions[v] || 0;
  const vise = viser(setActif);
  return (
    <div>
      <div>
      <h3 className="font-mono text-sm uppercase tracking-wide">Outre-mer</h3>
      <ul className="mt-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
        {OUTREMER.map((r) => {
          const niveau = niveauCarte(n(r.v), max);
          return (
            <li key={r.v}>
              <button
                type="button"
                aria-label={`${r.l} : ${texteReponses(n(r.v))}`}
                className={`w-full min-h-[84px] p-3 text-left border-2 flex flex-col justify-between gap-2 ${actif === r.v ? "border-accent" : "border-encre"} ${CLAIR(niveau) ? "text-primary-foreground" : "text-foreground"}`}
                style={{ backgroundColor: TEINTES[niveau] }}
                {...vise(r.v)}
                onMouseLeave={() => setActif(null)}
              >
                <span className="font-bold text-[14px] leading-tight">{r.l}</span>
                <span className="font-mono text-[20px] leading-none">{n(r.v)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      </div>

      <div className="mt-12 md:mt-16 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-8 lg:gap-16 items-start">
        <p className="text-[19px] sm:text-[21px] leading-snug font-semibold max-w-[34ch]">{PHRASE_CARTE}</p>
        <details className="group border-t-2 border-encre">
          <summary className="flex min-h-[52px] cursor-pointer items-center justify-between gap-4 font-bold text-[17px] list-none [&::-webkit-details-marker]:hidden">
            Voir le tableau des réponses par région
            <span aria-hidden className="font-mono text-[22px] leading-none group-open:rotate-45 transition-transform motion-reduce:transition-none">+</span>
          </summary>
          <div className="overflow-x-auto pt-2 pb-1">
      <table className="w-full text-[15px] border-2 border-encre bg-surface">
        <caption className="text-left font-mono text-sm uppercase tracking-wide pb-3">Région – réponses</caption>
        <thead>
          <tr className="border-b-2 border-encre">
            <th scope="col" className="text-left px-3 py-2">Région</th>
            <th scope="col" className="text-right px-3 py-2">Réponses</th>
          </tr>
        </thead>
        {lignesTableau(compteurs).map((g) => (
          <tbody key={g.titre}>
            <tr className="bg-background border-b border-filet">
              <th scope="colgroup" colSpan={2} className="text-left px-3 py-2 font-mono text-[13px] uppercase tracking-wide">{g.titre}</th>
            </tr>
            {g.lignes.map((l) => (
              <tr key={l.v} className="border-b border-filet last:border-0">
                <th scope="row" className="text-left font-normal px-3 py-2">{l.l}</th>
                <td className="text-right font-mono px-3 py-2">{l.n}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
          </div>
        </details>
      </div>
    </div>
  );
};
