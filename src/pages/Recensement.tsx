import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SEOHead from "@/components/SEOHead";
import { CarteDetail, CarteMetropole } from "@/components/recensement/CarteRecensement";
import EnteteRecensement from "@/components/recensement/EnteteRecensement";
import PiedRecensement from "@/components/recensement/PiedRecensement";
import { lecteurDiscret } from "@/components/PlayerBar";
import { usePlayer } from "@/contexts/PlayerContext";
import { useEtatRecensement } from "@/lib/recensementAdmin";
import FormReseau from "@/components/recensement/FormReseau";
import { btnListen, btnSecondary, container, h1Ligne, linkUnderline } from "@/lib/pds";
import { PAGES, breadcrumbLd } from "@/lib/seo";
import {
  CHEMIN_QUESTIONNAIRE, FAQ_RECENSEMENT, groupesPodcasts, PHRASE_APPEL, POURQUOI_RECENSEMENT, SEO_RECENSEMENT, SIGNATURE_RECENSEMENT,
  SOUS_TITRE_RECENSEMENT, TITRE_RECENSEMENT, compteurVisible, couvertureReseau, estNational, faqRecensementLd, lienSur, logoSur, regionsRepresentees, relaisPropre, texteRegions,
  texteReponses, useCompteurs, usePodcastsRecenses, useReseaux, type ReseauPublic,
} from "@/lib/recensement";

const bande = "py-16 md:py-24";
const repere = "font-mono text-[13px] uppercase tracking-[0.08em]";
const h2 = "title-section text-[38px] sm:text-[56px]";
const btnRepondre = `${btnListen} min-h-[56px] px-9 text-[18px]`;
const MENTION = { co_porteur: "Co-porteur du recensement", partenaire: "Partenaire du recensement", signale: "" } as const;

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

/** /recensement : l'appel à répondre et la carte d'abord, puis le plaidoyer, les réseaux, les podcasts recensés et les questions fréquentes. */
const Recensement = () => {
  const [params, setParams] = useSearchParams();
  const recherche = params.get("podcast") || "";
  const relais = relaisPropre(params.get("reseau"));
  const versQuestionnaire = `${CHEMIN_QUESTIONNAIRE}${relais ? `?reseau=${relais}` : ""}`;
  const { data: compteurs, isError: sansCompteurs } = useCompteurs();
  const { data: podcasts = [] } = usePodcastsRecenses();
  const { data: reseaux = [] } = useReseaux();
  const { data: etat, isError: sansEtat } = useEtatRecensement();
  const [formOuvert, setFormOuvert] = useState(false);
  const [actif, setActif] = useState<string | null>(null);

  // Le total ne s'affiche qu'à partir du seuil réglé dans l'admin ; en attendant, une phrase d'appel. La carte, elle, est toujours là.
  const seuilConnu = etat || sansEtat;
  const avecChiffre = !!compteurs && !!etat && compteurVisible(compteurs.total, etat.seuil);
  const enAttente = !sansCompteurs && (!compteurs || !seuilConnu);

  // Sur téléphone, « Je réponds » reste à portée de pouce dès que le bouton du haut sort de l'écran (au-dessus du lecteur s'il est affiché).
  const boutonHaut = useRef<HTMLAnchorElement>(null);
  const [barre, setBarre] = useState(false);
  useEffect(() => {
    const el = boutonHaut.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const o = new IntersectionObserver(([e]) => setBarre(!e.isIntersecting));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const { playing, current } = usePlayer();
  const lecteurAffiche = !lecteurDiscret(PAGES.recensement) || playing || current > 0;

  // Les réseaux nationaux forment un sous-groupe à part, quel que soit leur rôle.
  const nationaux = reseaux.filter(estNational);
  const regionaux = reseaux.filter((r) => !estNational(r));
  const porteurs = regionaux.filter((r) => r.role === "co_porteur");
  const partenaires = regionaux.filter((r) => r.role === "partenaire");
  const signales = regionaux.filter((r) => r.role === "signale");
  const sousTitre = "mt-10 font-mono text-[13px] uppercase tracking-widest text-muted-foreground";
  const parRegion = groupesPodcasts(podcasts, recherche);

  const jsonLd = [
    breadcrumbLd([{ name: "Accueil", path: "/" }, { name: TITRE_RECENSEMENT, path: PAGES.recensement }]),
    faqRecensementLd(),
  ];

  return (
    <>
      <SEOHead title={SEO_RECENSEMENT.title} description={SEO_RECENSEMENT.description} path={PAGES.recensement} image={SEO_RECENSEMENT.image} jsonLd={jsonLd} />
      <EnteteRecensement relais={relais} />
      <main className="min-h-screen">
        {/* 1. Titre, appel et carte : visibles ensemble dès le premier écran sur ordinateur */}
        <div className={`${container} pt-8 md:pt-12 pb-16 md:pb-24`}>
          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-12 lg:gap-16 items-start">
            <div>
              <h1 className="title-page text-[68px] sm:text-[112px] lg:text-[104px] xl:text-[128px]">
                <span className="block">{TITRE_RECENSEMENT}</span>
                <span className="sr-only"> – </span>
                <span className={h1Ligne}>{SOUS_TITRE_RECENSEMENT}</span>
              </h1>
              <p className="mt-6 text-[17px] sm:text-lg leading-relaxed max-w-[52ch]">{SIGNATURE_RECENSEMENT}</p>

              <div className="mt-9 border-l-[6px] border-accent pl-5 sm:pl-6 min-h-[84px] flex flex-col justify-center" aria-live="polite">
                {avecChiffre && compteurs ? (
                  <>
                    <p className="title-page text-[64px] sm:text-[88px] text-primary">{texteReponses(compteurs.total)}</p>
                    <p className={`mt-3 ${repere}`}>{texteRegions(regionsRepresentees(compteurs))}</p>
                  </>
                ) : !enAttente ? (
                  <p className="title-section text-[30px] sm:text-[38px] max-w-[16ch]">{PHRASE_APPEL}</p>
                ) : null}
              </div>
              <Link ref={boutonHaut} to={versQuestionnaire} className={`${btnRepondre} mt-8 w-full sm:w-auto`}>Je réponds</Link>
              <p className={`mt-4 ${repere} text-muted-foreground`}>Anonyme · 8 à 9 minutes</p>
            </div>

            <section aria-labelledby="rec-carte">
              <h2 id="rec-carte" className={`${repere} pb-3 mb-4 border-b-2 border-encre`}>Les réponses, région par région</h2>
              {compteurs ? (
                <CarteMetropole compteurs={compteurs} actif={actif} setActif={setActif} />
              ) : (
                <p className="text-muted-foreground min-h-[320px]">{sansCompteurs ? "La carte ne peut pas être affichée pour le moment. Le questionnaire, lui, fonctionne." : "Chargement de la carte…"}</p>
              )}
            </section>
          </div>

          {compteurs && (
            <div className="mt-12 md:mt-16">
              <CarteDetail compteurs={compteurs} actif={actif} setActif={setActif} />
            </div>
          )}
        </div>

        {/* 2. Pourquoi */}
        <section aria-labelledby="rec-pourquoi" className={`${bande} bg-encre text-surface`}>
          <div className={`${container} grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-8 lg:gap-16`}>
            <h2 id="rec-pourquoi" className={`${h2} text-accent max-w-[12ch]`}>Pourquoi ce recensement</h2>
            <div className="max-w-[62ch] space-y-6">
              {POURQUOI_RECENSEMENT.map((p, i) => (
                <p key={p.slice(0, 24)} className={i === 0 ? "text-[20px] sm:text-[23px] leading-[1.5] font-medium" : "text-[18px] sm:text-[19px] leading-[1.65]"}>{p}</p>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Réseaux */}
        <section aria-labelledby="rec-reseaux" className={`${bande} bg-surface border-y-2 border-encre`}>
          <div className={container}>
            <h2 id="rec-reseaux" className={`${h2} max-w-[18ch]`}>Les réseaux de podcasteurs en France</h2>
            {nationaux.length > 0 && regionaux.length > 0 && <h3 className={sousTitre}>Réseaux régionaux</h3>}
            {[...porteurs, ...partenaires].length > 0 && (
              <ul className={`${nationaux.length > 0 ? "mt-4" : "mt-8"} grid gap-4 md:grid-cols-2 lg:grid-cols-3`}>
                {[...porteurs, ...partenaires].map((r) => (
                  <li key={r.nom} className="border-2 border-encre bg-background p-5 flex flex-col gap-4">
                    <Blason r={r} />
                    <div>
                      <p className="font-mono text-[13px] uppercase tracking-wide text-accent-text">{MENTION[r.role]}</p>
                      <p className="mt-1 text-[19px]"><NomReseau r={r} /></p>
                      {(r.regions.length > 0 || r.ville) && (
                        <p className="mt-1 text-[15px] text-muted-foreground">{[couvertureReseau(r), r.ville].filter(Boolean).join(" · ")}</p>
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
                    <span className="text-[15px] text-muted-foreground">{[couvertureReseau(r), r.ville].filter(Boolean).join(" · ")}</span>
                  </li>
                ))}
              </ul>
            )}
            {nationaux.length > 0 && (
              <>
                <h3 className={sousTitre}>Réseaux nationaux</h3>
                <ul className="mt-4 border-t border-encre">
                  {nationaux.map((r) => (
                    <li key={r.nom} className="border-b border-filet py-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                      <span className="text-[17px]">
                        <NomReseau r={r} />
                        {r.role !== "signale" && <span className="ml-3 font-mono text-[13px] uppercase tracking-wide text-accent-text">{MENTION[r.role]}</span>}
                      </span>
                      <span className="text-[15px] text-muted-foreground">{[couvertureReseau(r), r.ville].filter(Boolean).join(" · ")}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="mt-8">
              <button type="button" onClick={() => setFormOuvert((o) => !o)} aria-expanded={formOuvert} aria-controls="rec-form-reseau" className={`${btnSecondary} h-auto py-3 text-left leading-snug`}>
                Tu animes ou tu connais un réseau de podcasteurs ? Ajoute-le
              </button>
              {formOuvert && (
                <div id="rec-form-reseau" className="mt-5 border-2 border-encre bg-background p-5 sm:p-7 max-w-[760px]">
                  <FormReseau />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 4. Podcasts recensés */}
        <section aria-labelledby="rec-podcasts" className={bande}>
          <div className={container}>
            <h2 id="rec-podcasts" className={h2}>Les podcasts recensés</h2>
            <div className="mt-6 max-w-[560px]">
              <label htmlFor="rec-recherche-podcast" className="block font-bold mb-2">Rechercher un podcast par nom</label>
              <input id="rec-recherche-podcast" type="search" value={recherche}
                onChange={(e) => { const valeur = e.target.value; setParams((avant) => { const suite = new URLSearchParams(avant); if (valeur) suite.set("podcast", valeur); else suite.delete("podcast"); return suite; }, { replace: true, preventScrollReset: true }); }}
                className="w-full min-h-[48px] border-2 border-encre bg-surface px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />
            </div>
            {parRegion.length === 0 ? (
              <p className="mt-6 text-[17px] max-w-[60ch]">{recherche.trim() ? "Aucun podcast ne correspond à ta recherche." : "Les premiers podcasts apparaissent ici dès que l'équipe a relu les fiches de celles et ceux qui ont choisi d'être visibles."}</p>
            ) : (
              <div className="mt-8 border-t-2 border-encre">
                {parRegion.map(({ region, liste }) => (
                  <details key={region.v} className="border-b-2 border-encre">
                    <summary className="cursor-pointer py-4 font-bold text-[18px] sm:text-[21px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                      {region.l}<span className="ml-3 font-mono text-sm font-normal">{liste.length} podcast{liste.length > 1 ? "s" : ""}</span>
                    </summary>
                    <ul className="pb-4">
                      {liste.map((p) => (
                        <li key={`${p.nom_podcast}|${p.lien_ecoute}`} className="border-b border-filet">
                          <a href={p.lien_ecoute} target="_blank" rel="noopener nofollow" className="flex min-h-[44px] items-center justify-between gap-3 py-2 font-bold hover:text-primary">
                            <span>{p.nom_podcast}</span>
                            <span className="font-mono text-[13px] font-normal shrink-0">Écouter<span aria-hidden>&nbsp;↗</span><span className="sr-only"> (nouvel onglet)</span></span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5. Questions fréquentes */}
        <section aria-labelledby="rec-faq" className={bande}>
          <div className={`${container} grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-6 lg:gap-16`}>
            <h2 id="rec-faq" className={`${h2} max-w-[10ch]`}>Questions fréquentes</h2>
            <dl className="max-w-[68ch] border-t-2 border-encre">
              {FAQ_RECENSEMENT.map((f) => (
                <div key={f.q} className="border-b border-filet py-6">
                  <dt className="font-bold text-[19px] sm:text-[20px] leading-snug">{f.q}</dt>
                  <dd className="mt-2 text-[17px] leading-relaxed">{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 6. Bouton final et mention données */}
        <section aria-label="Répondre au questionnaire" className="bg-primary text-primary-foreground py-14 md:py-20">
          <div className={`${container} flex flex-wrap items-end justify-between gap-x-12 gap-y-8`}>
            <p>
              <span className="block title-page text-[56px] sm:text-[96px]">{TITRE_RECENSEMENT}</span>
              <span className="block mt-3 text-[19px] sm:text-[22px] font-semibold">{SOUS_TITRE_RECENSEMENT}</span>
            </p>
            <Link to={versQuestionnaire} className={`${btnRepondre} w-full sm:w-auto`}>Je réponds</Link>
          </div>
        </section>
        <div className={`${container} pb-28 md:pb-16`}>
          <PiedRecensement />
        </div>
      </main>

      {/* Téléphone : « Je réponds » fixé en bas dès que le bouton du haut n'est plus à l'écran */}
      {barre && (
        <div className={`md:hidden print:hidden fixed inset-x-0 z-40 bg-background border-t-2 border-encre px-5 py-3 ${lecteurAffiche ? "bottom-[132px]" : "bottom-0"}`}>
          <Link to={versQuestionnaire} className={`${btnListen} w-full min-h-[52px] text-[17px]`}>Je réponds</Link>
        </div>
      )}
    </>
  );
};

export default Recensement;
