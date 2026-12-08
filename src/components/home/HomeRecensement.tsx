import { Link } from "react-router-dom";
import { container } from "@/lib/pds";
import { PAGES } from "@/lib/seo";
import { SOUS_TITRE_RECENSEMENT, TITRE_RECENSEMENT, texteReponses, useCompteurs } from "@/lib/recensement";

/** Bandeau « On se compte » sur l'accueil : le compteur en direct et le lien vers la page du recensement. */
const HomeRecensement = () => {
  const { data: compteurs } = useCompteurs();
  return (
    <section aria-labelledby="home-recensement" className="bg-encre text-surface">
      <Link to={PAGES.recensement} className={`${container} group py-5 sm:py-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 focus-visible:outline-offset-[-4px]`}>
        <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span id="home-recensement" role="heading" aria-level={2} className="title-page text-[34px] sm:text-[44px] text-accent">{TITRE_RECENSEMENT}</span>
          <span className="text-[16px] sm:text-[17px]">{SOUS_TITRE_RECENSEMENT}</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {compteurs && <span className="font-mono text-[15px] sm:text-[17px]">{texteReponses(compteurs.total)}</span>}
          <span className="font-bold underline underline-offset-4 decoration-2 group-hover:decoration-accent">Voir le recensement<span aria-hidden>&nbsp;→</span></span>
        </span>
      </Link>
    </section>
  );
};

export default HomeRecensement;
