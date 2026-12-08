import { Link } from "react-router-dom";
import { container } from "@/lib/pds";
import { CHEMIN_RECENSEMENT, TITRE_RECENSEMENT, logoSur, useReseaux } from "@/lib/recensement";

/**
 * En-tête propre au recensement, à la place du menu du site : « On se compte » et les deux co-porteurs.
 * Le recensement est national et co-porté : ni navigation ni bouton d'adhésion des Podcasteur·euses du Sud ici.
 */
const EnteteRecensement = ({ relais }: { relais?: string | null }) => {
  const { data: reseaux = [] } = useReseaux();
  const porteurs = reseaux.filter((r) => r.role === "co_porteur");
  return (
    <header className="border-b-2 border-encre bg-background print:hidden">
      <div className={`${container} min-h-[60px] sm:min-h-[68px] py-2 flex items-center justify-between gap-4`}>
        <Link to={`${CHEMIN_RECENSEMENT}${relais ? `?reseau=${relais}` : ""}`} className="title-page text-[26px] sm:text-[32px] min-h-[44px] inline-flex items-center shrink-0">
          {TITRE_RECENSEMENT}
        </Link>
        {porteurs.length > 0 && (
          <ul aria-label="Co-porteurs du recensement" className="flex items-center gap-2 sm:gap-3 min-w-0">
            {porteurs.map((r) => {
              const logo = logoSur(r.logo);
              return (
                <li key={r.nom} className="min-w-0">
                  {logo ? (
                    <img src={logo} alt={r.nom} width={40} height={40} className="h-9 sm:h-10 w-auto max-w-[96px] object-contain" />
                  ) : (
                    <span className="block max-w-[104px] sm:max-w-[150px] border-l-2 border-encre pl-2 font-mono text-[11px] sm:text-[12px] leading-tight uppercase">{r.nom}</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </header>
  );
};

export default EnteteRecensement;
