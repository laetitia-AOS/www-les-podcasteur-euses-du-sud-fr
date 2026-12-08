import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { CHEMIN_RECENSEMENT } from "@/lib/recensement";
import Partage from "./Partage";
import { FormResultats, FormVisible } from "./FormulairesFin";

const Volet = ({ titre, children }: { titre: string; children: React.ReactNode }) => {
  const [ouvert, setOuvert] = useState(false);
  const zone = useId();
  return (
    <div className="border-2 border-encre bg-surface">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-expanded={ouvert}
        aria-controls={zone}
        className="w-full min-h-[56px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left font-bold text-[17px]"
      >
        <span>{titre}</span>
        <ChevronDown className={`w-5 h-5 shrink-0 motion-safe:transition-transform ${ouvert ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {/* Le formulaire reste en mémoire quand le volet est refermé */}
      <div id={zone} hidden={!ouvert} className="px-4 sm:px-5 pb-5 pt-1">{children}</div>
    </div>
  );
};

/** Les trois suites possibles après la réponse : être visible, recevoir les résultats, signaler un réseau. */
export const SuitesFin = ({ relais }: { relais: string | null }) => (
  <section aria-labelledby="suites-titre" className="mt-12">
    <h2 id="suites-titre" className="title-section text-[30px] sm:text-[36px]">Et aussi</h2>
    <div className="mt-5 space-y-3">
      <Volet titre="Être visible dans le réseau de ma région"><FormVisible /></Volet>
      <Volet titre="Recevoir les résultats"><FormResultats /></Volet>
      <Link
        to={{ pathname: CHEMIN_RECENSEMENT, search: relais ? `?reseau=${relais}` : "", hash: "#reseaux" }}
        className="flex items-center justify-between gap-3 min-h-[56px] px-4 sm:px-5 py-3 border-2 border-encre bg-surface font-bold text-[17px] hover:bg-encre hover:text-surface transition-colors"
      >
        <span>Tu animes ou tu connais un réseau de podcasteurs ? Ajoute-le</span>
        <span aria-hidden>→</span>
      </Link>
    </div>
  </section>
);

/** Écran affiché juste après l'envoi de la réponse. */
const EcranFin = ({ relais }: { relais: string | null }) => (
  <>
    <h1 className="title-page text-[52px] sm:text-[80px]" tabIndex={-1} data-titre-etape>Merci.</h1>
    <div className="mt-6 space-y-4 text-[17px] leading-relaxed max-w-[64ch]">
      <p className="text-[21px] font-bold leading-snug">Ta réponse compte, mais seule, elle ne suffit pas.</p>
      <p>
        Aujourd'hui, quand on demande des aides pour le podcast à une Région, une DRAC ou une Ville, on nous demande combien nous sommes. Personne ne sait répondre. Les chiffres officiels s'appuient surtout sur des auteurs déjà installés et franciliens. Les indépendants, les associations, les podcasteurs en région ou en Outre-mer restent invisibles, et ce qui est invisible n'est pas financé.
      </p>
      <p>
        Ce recensement ne sert ni PDS ni un réseau en particulier. Il sert toute la filière : obtenir des aides adaptées, des studios accessibles, des tarifs justes, et une place à la table quand les décisions se prennent.
      </p>
      <p>
        Plus on est nombreux à répondre, plus on pèse. Pense à 3 podcasteurs que tu connais et envoie-leur le lien maintenant. Ça prend 30 secondes.
      </p>
    </div>
    <div className="mt-8"><Partage relais={relais} /></div>
    <SuitesFin relais={relais} />
  </>
);

export default EcranFin;
