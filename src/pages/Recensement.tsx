import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import CarteRecensement from "@/components/recensement/CarteRecensement";
import FormReseau from "@/components/recensement/FormReseau";
import MentionDonnees from "@/components/recensement/MentionDonnees";
import { btnListen, btnPrimary, btnSecondary, container, h1Ligne, linkUnderline } from "@/lib/pds";
import { PAGES, breadcrumbLd } from "@/lib/seo";
import {
  CHEMIN_QUESTIONNAIRE, FAQ_RECENSEMENT, GROUPES_REGIONS, POURQUOI_RECENSEMENT, REGIONS, SEO_RECENSEMENT, SIGNATURE_RECENSEMENT,
  SOUS_TITRE_RECENSEMENT, TITRE_RECENSEMENT, faqRecensementLd, libelleRegions, regionsRepresentees, relaisPropre, texteRegions,
  texteReponses, useCompteurs, usePodcastsRecenses, useReseaux, type ReseauPublic,
} from "@/lib/recensement";

const section = "mt-16 md:mt-24 pt-8 border-t-2 border-encre";
const h2 = "title-section text-[36px] sm:text-[52px]";
const MENTION = { co_porteur: "Co-porteur du recensement", partenaire: "Partenaire du recensement", signale: "" } as const;

/** Le logo d'un réseau n'est affiché que s'il vient du site ou d'une adresse https. */
const logoSur = (logo?: string | null) => (logo && (/^\/[^/]/.test(logo) || /^https:\/\//.test(logo)) ? logo : null);
const lienSur = (lien?: string | null) => (lien && /^https?:\/\//i.test(lien) ? lien : null);

/** Logo d'un réseau, ou son nom dans le même cadre tant qu'aucun logo n'est déposé. */
const Blason = ({ r, grand = false }: { r: ReseauPublic; grand?: boolean }) => {
  const logo = logoSur(r.logo);
  const taille = grand ? "h-24 sm:h-28 min-w-[96px] sm:min-w-[112px]" : "h-16 sm:h-20 min-w-[64px] sm:min-w-[80px]";
  return logo ? (
    <img src={logo} alt={`Logo de ${r.nom}`} loading="lazy" className={`${taille} w-auto max-w-[240px] self-start object-contain border-2 border-encre bg-surface`} />
  ) : (
    <span className={`${taille} max-w-[240px] self-start inline-flex items-center px-4 border-2 border-encre bg-surface title-section ${grand ? "text-[20px] sm:text-[24px]" : "text-[16px] sm:text-[18px]"}`}>{r.nom}</span>
  );
};

const NomReseau = ({ r }: { r: ReseauPublic }) => {
  const lien = lienSur(r.lien);
  return lien ? <a href={lien} target="_blank" rel="noopener noreferrer" className={linkUnderline}>{r.nom}</a> : <span className="font-bold">{r.nom}</span>;
};

/** /recensement : page de présentation de « On se compte », avec le compteur, la carte, les podcasts recensés et les réseaux. */
const Recensement = () => {
  const [params] = useSearchParams();
  const relais = relaisPropre(params.get("reseau"));
  const versQuestionnaire = `${CHEMIN_QUESTIONNAIRE}${relais ? `?reseau=${relais}` : ""}`;
  const { data: compteurs, isError: sansCompteurs } = useCompteurs();
  const { data: podcasts = [] } = usePodcastsRecenses();
  const { data: reseaux = [] } = useReseaux();
  const [formOuvert, setFormOuvert] = useState(false);

  const porteurs = reseaux.filter((r) => r.role === "co_porteur");
  const partenaires = reseaux.filter((r) => r.role === "partenaire");
  const signales = reseaux.filter((r) => r.role === "signale");
  const parRegion = GROUPES_REGIONS.flatMap((g) => REGIONS.filter((r) => r.groupe === g.groupe))
    .map((r) => ({ region: r, liste: podcasts.filter((p) => p.region === r.v && lienSur(p.lien_ecoute)) }))
    .filter((g) => g.liste.length > 0);

  const jsonLd = [
    breadcrumbLd([{ name: "Accueil", path: "/" }, { name: TITRE_RECENSEMENT, path: PAGES.recensement }]),
    faqRecensementLd(),
  ];

  return (
    <>
      <SEOHead title={SEO_RECENSEMENT.title} description={SEO_RECENSEMENT.description} path={PAGES.recensement} image={SEO_RECENSEMENT.image} jsonLd={jsonLd} />
      <Navbar />
      <main className="min-h-screen pt-16 md:pt-[76px] pb-20">
        <div className={`${container} pt-10 md:pt-14`}>
          <h1 className="title-page text-[64px] sm:text-[112px] lg:text-[136px]">
            <span className="block">{TITRE_RECENSEMENT}</span>
            <span className="sr-only"> – </span>
            <span className={h1Ligne}>{SOUS_TITRE_RECENSEMENT}</span>
          </h1>
          <p className="mt-6 text-lg max-w-[62ch]">{SIGNATURE_RECENSEMENT}</p>
          {(porteurs.length > 0 || partenaires.length > 0) && (
            <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-5">
              {porteurs.length > 0 && (
                <ul className="flex flex-wrap items-center gap-3" aria-label="Co-porteurs du recensement">
                  {porteurs.map((r) => <li key={r.nom}><Blason r={r} grand /></li>)}
                </ul>
              )}
              {partenaires.length > 0 && (
                <ul className="flex flex-wrap items-center gap-3" aria-label="Partenaires du recensement">
                  {partenaires.map((r) => <li key={r.nom}><Blason r={r} /></li>)}
                </ul>
              )}
            </div>
          )}

          {/* 1. Compteur en direct */}
          <section aria-labelledby="rec-compteur" className="mt-10 md:mt-14 bg-primary text-primary-foreground border-2 border-encre p-6 sm:p-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div>
              <h2 id="rec-compteur" className="font-mono text-sm uppercase tracking-wide text-primary-foreground">Le compteur, en direct</h2>
              <p className="mt-3 title-page text-[72px] sm:text-[120px]" aria-live="polite">
                {compteurs ? texteReponses(compteurs.total) : sansCompteurs ? "—" : "…"}
              </p>
              {compteurs && <p className="mt-3 font-mono text-[15px] sm:text-[17px]">{texteRegions(regionsRepresentees(compteurs))}</p>}
              {sansCompteurs && <p className="mt-3 text-[15px]">Le compteur ne répond pas pour le moment. Le questionnaire, lui, fonctionne.</p>}
            </div>
            <Link to={versQuestionnaire} className={`${btnListen} min-h-[56px] px-8 text-[18px]`}>Je réponds</Link>
          </section>

          {/* 2. Pourquoi */}
          <section aria-labelledby="rec-pourquoi" className={section}>
            <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-6 lg:gap-16">
              <h2 id="rec-pourquoi" className={h2}>Pourquoi ce recensement</h2>
              <div className="space-y-5 text-[18px] sm:text-[19px] leading-relaxed max-w-[65ch]">
                {POURQUOI_RECENSEMENT.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
              </div>
            </div>
          </section>

          {/* 3. Carte */}
          <section aria-labelledby="rec-carte" className={section}>
            <h2 id="rec-carte" className={h2}>Les réponses, région par région</h2>
            <div className="mt-8">
              {compteurs ? <CarteRecensement compteurs={compteurs} /> : <p className="text-muted-foreground">{sansCompteurs ? "La carte ne peut pas être affichée pour le moment." : "Chargement de la carte…"}</p>}
            </div>
          </section>

          {/* 4. Podcasts recensés */}
          <section aria-labelledby="rec-podcasts" className={section}>
            <h2 id="rec-podcasts" className={h2}>Les podcasts recensés</h2>
            {parRegion.length === 0 ? (
              <p className="mt-6 text-[17px] max-w-[60ch]">Les premiers podcasts apparaissent ici dès que l'équipe a relu les fiches de celles et ceux qui ont choisi d'être visibles.</p>
            ) : (
              <div className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
                {parRegion.map(({ region, liste }) => (
                  <div key={region.v}>
                    <h3 className="font-mono text-sm uppercase tracking-wide pb-2 border-b border-encre">{region.l}</h3>
                    <ul className="mt-2">
                      {liste.map((p) => (
                        <li key={`${p.nom_podcast}|${p.lien_ecoute}`} className="border-b border-filet">
                          <a href={p.lien_ecoute} target="_blank" rel="noopener nofollow" className="flex min-h-[44px] items-center justify-between gap-3 py-2 font-bold hover:text-primary">
                            <span>{p.nom_podcast}</span>
                            <span className="font-mono text-[13px] font-normal shrink-0">Écouter<span aria-hidden>&nbsp;↗</span><span className="sr-only"> (nouvel onglet)</span></span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 5. Réseaux */}
          <section aria-labelledby="rec-reseaux" className={section}>
            <h2 id="rec-reseaux" className={h2}>Les réseaux de podcasteurs en France</h2>
            {[...porteurs, ...partenaires].length > 0 && (
              <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[...porteurs, ...partenaires].map((r) => (
                  <li key={r.nom} className="border-2 border-encre bg-surface p-5 flex flex-col gap-4">
                    <Blason r={r} />
                    <div>
                      <p className="font-mono text-[13px] uppercase tracking-wide text-accent-text">{MENTION[r.role]}</p>
                      <p className="mt-1 text-[19px]"><NomReseau r={r} /></p>
                      {(r.regions.length > 0 || r.ville) && (
                        <p className="mt-1 text-[15px] text-muted-foreground">{[libelleRegions(r.regions), r.ville].filter(Boolean).join(" · ")}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {signales.length > 0 && (
              <ul className="mt-8 border-t border-encre">
                {signales.map((r) => (
                  <li key={r.nom} className="border-b border-filet py-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <span className="text-[17px]"><NomReseau r={r} /></span>
                    <span className="text-[15px] text-muted-foreground">{[libelleRegions(r.regions), r.ville].filter(Boolean).join(" · ")}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8">
              <button type="button" onClick={() => setFormOuvert((o) => !o)} aria-expanded={formOuvert} aria-controls="rec-form-reseau" className={`${btnSecondary} h-auto py-3 text-left leading-snug`}>
                Tu animes ou tu connais un réseau de podcasteurs ? Ajoute-le
              </button>
              {formOuvert && (
                <div id="rec-form-reseau" className="mt-5 border-2 border-encre bg-surface p-5 sm:p-7 max-w-[760px]">
                  <FormReseau />
                </div>
              )}
            </div>
          </section>

          {/* Questions fréquentes */}
          <section aria-labelledby="rec-faq" className={section}>
            <h2 id="rec-faq" className={h2}>Questions fréquentes</h2>
            <dl className="mt-6 max-w-[75ch]">
              {FAQ_RECENSEMENT.map((f) => (
                <div key={f.q} className="border-b border-filet py-5">
                  <dt className="font-bold text-[19px]">{f.q}</dt>
                  <dd className="mt-2 text-[17px] leading-relaxed">{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* 6. Bouton et mention données */}
          <div className="mt-14 md:mt-20">
            <Link to={versQuestionnaire} className={`${btnPrimary} min-h-[56px] px-8 text-[18px]`}>Je réponds</Link>
          </div>
          <MentionDonnees />
        </div>
      </main>
      <Footer />
    </>
  );
};

export default Recensement;
