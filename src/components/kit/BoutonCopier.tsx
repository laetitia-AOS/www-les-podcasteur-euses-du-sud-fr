import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copie un texte dans le presse-papiers et le confirme, à l'écran et pour les lecteurs d'écran. */
const BoutonCopier = ({ texte, label = "Copier le texte", nom, className = "" }: { texte: string; label?: string; nom?: string; className?: string }) => {
  const [etat, setEtat] = useState<"repos" | "copie" | "echec">("repos");
  useEffect(() => {
    if (etat === "repos") return;
    const t = setTimeout(() => setEtat("repos"), 2500);
    return () => clearTimeout(t);
  }, [etat]);
  const copier = async () => {
    try { await navigator.clipboard.writeText(texte); setEtat("copie"); } catch { setEtat("echec"); }
  };
  return (
    <button
      type="button"
      onClick={copier}
      aria-label={nom ? `${label} : ${nom}` : undefined}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 border-2 border-encre bg-transparent text-[15px] font-bold leading-none hover:bg-encre hover:text-surface transition-colors motion-reduce:transition-none ${className}`}
    >
      {etat === "copie" ? <Check className="w-4 h-4" aria-hidden /> : <Copy className="w-4 h-4" aria-hidden />}
      <span aria-live="polite">{etat === "copie" ? "Copié" : etat === "echec" ? "Copie impossible" : label}</span>
    </button>
  );
};

export default BoutonCopier;
