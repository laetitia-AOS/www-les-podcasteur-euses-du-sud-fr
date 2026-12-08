import { useId } from "react";
import { labelCls, Req } from "@/components/adherer/fields";
import { CHAMP_PIEGE, type Choix } from "@/lib/recensement";

/** Un seul choix parmi plusieurs. Recliquer sur le choix coché l'efface (les questions sont facultatives). */
export const ChoixUnique = ({ legend, options, value, onChange, requis = false }: {
  legend: string;
  options: readonly Choix[];
  value: string;
  onChange: (v: string) => void;
  requis?: boolean;
}) => {
  const name = useId();
  return (
    <fieldset>
      <legend className={labelCls}>{legend}{requis && <Req />}</legend>
      <div className="grid sm:grid-cols-2 gap-2">
        {options.map((o) => {
          const checked = value === o.v;
          return (
            <label key={o.v} className={`flex items-start gap-3 px-3 py-3 border text-[15px] cursor-pointer ${checked ? "border-encre bg-primary text-primary-foreground" : "border-filet bg-surface hover:border-encre"}`}>
              <input
                type="radio"
                name={name}
                checked={checked}
                onChange={() => onChange(o.v)}
                onClick={() => { if (checked && !requis) onChange(""); }}
                className="mt-1 h-4 w-4 accent-accent shrink-0"
              />
              <span>{o.l}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

/** Champ piège : hors écran et hors tabulation, donc rempli seulement par un robot. */
export const ChampPiege = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const id = useId();
  return (
    <div aria-hidden className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden">
      <label htmlFor={id}>Ne remplis pas ce champ</label>
      <input id={id} name={CHAMP_PIEGE} type="text" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
};
