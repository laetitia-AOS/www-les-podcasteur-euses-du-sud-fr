import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import logoPds from "@/assets/logo-pds.png";
import TexteRiche from "@/components/onde/TexteRiche";
import BoutonEcoute, { type Resoudre } from "@/components/onde/BoutonEcoute";
import { VueEvenements, VueNouveauxMembres, VuePodcast, VuePodcastsReseau, texteBloc, titreBloc } from "@/components/onde/BlocsAuto";
import { VueDepot } from "@/components/onde/BlocDepot";
import EncartDepot from "@/components/onde/EncartDepot";
import { AVIS_CHOIX, AVIS_QUESTION, lienAvis } from "../../../supabase/functions/_shared/onde-gabarit";
import PiedNumero from "@/components/onde/PiedNumero";
import { ImpressionCtx, QrEcoute, QrLien, SonCtx, useImpression } from "@/components/onde/impressionOnde";
import { ANCRE_ECOUTER, ancreBloc } from "@/lib/ondePied";
import { container, btnPrimary, btnSecondary, linkUnderline } from "@/lib/pds";
import {
  NOM_ONDE, boutonVieAsso, estBoutonVieAsso, estVieAsso, lienHttps, lienSur, moisAnnee, numeroRubrique, numerosAffiches, positionImage,
  type Bloc, type BlocBouton, type BlocCeQuiBouge, type BlocImages, type BlocTexte, type Chiffre, type NumeroOnde,
} from "@/lib/onde";

const identite: Resoudre = (u) => u;

/** Chiffres en très grand, dans une grille 2 × 2 encadrée de noir. */
const Chiffres = ({ chiffres }: { chiffres: Chiffre[] }) => {
  const cs = chiffres.filter((c) => c.valeur || c.libelle);
  if (!cs.length) return null;
  return (
    <dl className="grid grid-cols-2 border-2 border-encre bg-surface max-w-[860px] break-inside-avoid">
      {cs.map((c, i) => (
        <div key={i} className={`p-4 sm:p-7 min-w-0 border-encre ${i % 2 === 0 ? "border-r-2" : ""} ${i < cs.length - (cs.length % 2 === 0 ? 2 : 1) ? "border-b-2" : ""}`}>
          <dt className="sr-only">{c.libelle}</dt>
          <dd>
            <span className="block title-page text-[44px] sm:text-[80px] lg:text-[96px] text-primary break-words">{c.valeur}</span>
            <span aria-hidden className="block mt-2 sm:mt-3 text-[15px] sm:text-[17px] font-semibold leading-snug">{c.libelle}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
};

/** Galerie : une photo en grand ; deux photos ou plus en rangée de vignettes carrées (3 par ligne, 2 sur téléphone) ; légende du bloc dessous. */
const Galerie = ({ b, resoudre }: { b: BlocImages; resoudre: Resoudre }) => {
  const imgs = b.images.filter((i) => i.url);
  if (!imgs.length) return null;
  return (
    <figure className="space-y-3">
      {imgs.length === 1 ? (
        <img src={resoudre(imgs[0].url)} alt={imgs[0].alt || ""} loading="lazy" className="block w-full h-auto max-h-[720px] object-cover border-2 border-encre" />
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {imgs.map((img, i) => (
            <li key={`${img.url}-${i}`}>
              <img src={resoudre(img.url)} alt={img.alt || ""} loading="lazy" className="block w-full aspect-square object-cover border-2 border-encre" />
            </li>
          ))}
        </ul>
      )}
      {(b.legende || "").trim() && <figcaption className="font-mono text-[12px] sm:text-[13px] text-muted-foreground">{b.legende}</figcaption>}
    </figure>
  );
};

/**
 * Bloc « texte » : avec une image, deux colonnes sur ordinateur (image sur 40 % de la largeur, à gauche ou à droite, cadre encre,
 * crédit en petit mono dessous) ; sur téléphone, l'image passe au-dessus du texte, en pleine largeur.
 */
const VueTexte = ({ b, resoudre }: { b: BlocTexte; resoudre: Resoudre }) => {
  const corps = (
    <>
      {b.titre && <h2 className={`${titreBloc} mb-5`}>{b.titre}</h2>}
      {b.texte && <TexteRiche texte={b.texte} className={texteBloc} />}
    </>
  );
  if (!b.image) return corps;
  const droite = positionImage(b.image_position) === "droite";
  return (
    <div className="grid gap-6 md:gap-10 md:grid-cols-5 items-start">
      <figure className={`md:col-span-2 break-inside-avoid ${droite ? "md:order-2" : ""}`}>
        <img src={resoudre(b.image)} alt={b.image_alt || ""} loading="lazy" className="block w-full h-auto border-2 border-encre" />
        {(b.image_credit || "").trim() && <figcaption className="mt-2 font-mono text-[11px] sm:text-[12px] text-muted-foreground">{b.image_credit}</figcaption>}
      </figure>
      <div className="md:col-span-3 min-w-0">{corps}</div>
    </div>
  );
};

const Lien = ({ href, className, children }: { href: string; className: string; children: React.ReactNode }) =>
  href.startsWith("/") ? (
    <Link to={href} className={className}>{children}</Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}<span className="sr-only"> (nouvel onglet)</span>
    </a>
  );

/** « Ce qui bouge » : titre, texte, question mise en avant, « Lire la source → » (QR code dans le PDF). */
const VueCeQuiBouge = ({ b }: { b: BlocCeQuiBouge }) => {
  const impression = useImpression();
  const source = (b.source_lien || "").trim();
  const nomSource = (b.source_nom || "").trim();
  return (
    <div className="space-y-6">
      {b.titre && <h2 className={titreBloc}>{b.titre}</h2>}
      {b.texte && <TexteRiche texte={b.texte} className={texteBloc} />}
      {(b.question || "").trim() && (
        <div className="border-2 border-encre border-l-[10px] border-l-accent bg-surface p-5 sm:p-6 break-inside-avoid max-w-[860px]">
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-accent-text">La question aux membres</p>
          <p className="mt-2 font-display font-black text-[22px] sm:text-[26px] leading-tight">{b.question}</p>
        </div>
      )}
      {lienHttps(source) && (impression ? (
        <QrLien url={source} libelle={nomSource ? `Lire la source : ${nomSource}` : "Lire la source"} />
      ) : (
        <p className="text-[15px]">
          {nomSource && <span className="text-muted-foreground">Source : {nomSource} · </span>}
          <a href={source} target="_blank" rel="noopener noreferrer" className={`${linkUnderline} font-bold inline-flex items-center min-h-[44px]`}>
            Lire la source →<span className="sr-only">{nomSource ? ` : ${nomSource}` : ""} (nouvel onglet)</span>
          </a>
        </p>
      ))}
      {!lienHttps(source) && nomSource && <p className="text-[15px] text-muted-foreground">Source : {nomSource}</p>}
    </div>
  );
};

const ContenuBloc = ({ b, n, resoudre }: { b: Bloc; n: NumeroOnde; resoudre: Resoudre }) => {
  const impression = useImpression();
  switch (b.type) {
    case "texte":
      return <VueTexte b={b} resoudre={resoudre} />;
    case "images":
      return <Galerie b={b} resoudre={resoudre} />;
    case "audio": {
      const qui = [b.podcast, b.createur].filter(Boolean).join(" · ");
      return (
        <div className="border-2 border-encre bg-surface p-5 flex items-start gap-4 max-w-[860px]">
          {!impression && <BoutonEcoute n={n} extrait={b} resoudre={resoudre} label={b.titre || "extrait"} />}
          <div className="min-w-0">
            <p className="font-bold text-[18px] leading-snug">{b.titre || "Extrait"}</p>
            {qui && <p className="text-[15px] text-muted-foreground mt-0.5">{qui}</p>}
            {b.lien && lienSur(b.lien) && (
              <Lien href={b.lien} className={`${linkUnderline} text-[15px] mt-2 inline-flex items-center gap-1 min-h-[44px]`}>
                Écouter l'épisode complet <ExternalLink className="w-3.5 h-3.5" aria-hidden />
              </Lien>
            )}
            {impression && b.url && <QrEcoute libelle="Écouter l'extrait" className="mt-4" />}
          </div>
        </div>
      );
    }
    case "bouton":
      return b.libelle && b.lien && lienSur(b.lien) ? <Lien href={b.lien} className={btnPrimary}>{b.libelle}</Lien> : null;
    case "chiffres":
      return <Chiffres chiffres={b.chiffres} />;
    case "trimestre":
      return (
        <div className="space-y-8">
          {b.titre && <h2 className={titreBloc}>{b.titre}</h2>}
          {b.texte && <TexteRiche texte={b.texte} className={texteBloc} />}
          <Chiffres chiffres={b.chiffres} />
        </div>
      );
    case "evenements":
      return <VueEvenements b={b} />;
    case "podcast":
      return <VuePodcast b={b} n={n} resoudre={resoudre} />;
    case "nouveaux_membres":
      return <VueNouveauxMembres b={b} n={n} />;
    case "depot":
      return <VueDepot b={b} n={n} resoudre={resoudre} />;
    case "ce_qui_bouge":
      return <VueCeQuiBouge b={b} />;
    case "podcasts_reseau":
      return <VuePodcastsReseau b={b} />;
  }
};

/** Étiquette d'une rubrique : numéro + libellé, en mono (bleu ; encre sur le panneau orange). */
const Etiquette = ({ id, numero, rubrique, panneau = false }: { id: string; numero: string | null; rubrique?: string; panneau?: boolean }) => (
  <p id={id} className={`font-mono text-[13px] sm:text-sm font-semibold uppercase tracking-[0.08em] break-after-avoid ${panneau ? "text-accent-foreground" : "text-primary"}`}>
    {numero}{numero && rubrique ? " — " : ""}{rubrique}
  </p>
);

/**
 * Un numéro de L'Onde du Sud tel qu'il s'affiche sur le site, au gabarit « magazine » :
 * bandeau noir (logo, « LES PODCASTEUR·EUSES DU SUD », « L'ONDE DU SUD · N°1 · DÉCEMBRE 2026 », titre — seul H1 — et chapeau),
 * bandeau « Écouter ce numéro », photo de couverture, puis les rubriques séparées par un filet noir épais
 * (numéro + étiquette en mono bleu, « À l'écoute » sans numéro), l'encart « Déposer pour L'Onde » et le pied fixe.
 * Le bloc dont l'étiquette est « Vie de l'asso » est un panneau orange pleine largeur ; le bouton qui le suit y est rangé.
 * « resoudre » : pour l'aperçu d'un brouillon, remplace les adresses des fichiers par des liens temporaires.
 * « impression » : version PDF (admin), chaque son remplacé par un QR code et un lien court.
 * « lienAbonnement » : cible du bouton « Recevoir L'Onde chaque mois » (formulaire de la page, sinon /onde#recevoir).
 * Ancres : #ecouter (version audio du numéro), #b01, #b02… (blocs), cibles des liens courts /o/1, /o/1/02.
 */
const NumeroVue = ({ n, resoudre = identite, impression = false, lienAbonnement }: { n: NumeroOnde; resoudre?: Resoudre; impression?: boolean; lienAbonnement?: string }) => {
  const numeros = numerosAffiches(n.blocs);
  return (
  <ImpressionCtx.Provider value={impression}>
  <article className={`onde-magazine ${impression ? "onde-pdf" : ""}`}>
    <header className="bg-encre text-background mt-5 print:mt-0">
      <div className={`${container} pt-5 pb-10 sm:pt-6 sm:pb-14`}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 font-mono text-[11px] sm:text-[13px] uppercase tracking-[0.08em] font-semibold">
          <p className="flex items-center gap-3 min-w-0">
            <img src={logoPds} alt="" width="44" height="44" className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 object-cover border-2 border-background" />
            <span>Les Podcasteur·euses du Sud</span>
          </p>
          <p className="text-accent">{NOM_ONDE} · N°{n.numero} · {moisAnnee(n.mois)}</p>
        </div>
        <h1 className="title-page text-background text-[52px] sm:text-[88px] lg:text-[120px] mt-9 sm:mt-14 max-w-[13ch] break-words">{n.titre || "Sans titre"}</h1>
        {n.chapeau && <p className="mt-6 sm:mt-8 text-[18px] sm:text-[22px] leading-snug max-w-[58ch]">{n.chapeau}</p>}
      </div>
    </header>

    {n.audio_url && (
      <section id={ANCRE_ECOUTER} aria-label="Version audio du numéro" className="scroll-mt-24 bg-primary text-primary-foreground break-inside-avoid">
        <div className={`${container} py-5 flex items-center gap-4`}>
          {impression ? (
            <SonCtx.Provider value={{ numero: n.numero }}>
              <QrEcoute libelle={n.audio_voix ? `Écouter ce numéro, lu par ${n.audio_voix}` : "Écouter ce numéro"} />
            </SonCtx.Provider>
          ) : (
            <>
              <BoutonEcoute n={n} resoudre={resoudre} label="ce numéro" />
              <div className="min-w-0">
                <p className="font-display font-black text-[22px] sm:text-[26px] leading-tight">Écouter ce numéro</p>
                {n.audio_voix && <p className="text-[15px] text-primary-foreground/85">Lu par {n.audio_voix}, la voix du mois</p>}
              </div>
            </>
          )}
        </div>
      </section>
    )}

    {n.couverture_url && (
      <div className="bg-encre">
        <img src={resoudre(n.couverture_url)} alt={n.couverture_alt || ""} className="block w-full max-w-[1240px] mx-auto max-h-[700px] object-cover" />
      </div>
    )}

    <div className="pt-12 md:pt-16 print:pt-8">
      {n.blocs.map((b, i) => {
        // Le bouton qui suit « Vie de l'asso » est affiché dans le panneau orange : seule son ancre reste ici
        if (estBoutonVieAsso(n.blocs, i)) return null;
        const panneau = estVieAsso(b.rubrique);
        const bouton = panneau ? (n.blocs[boutonVieAsso(n.blocs, i)] as BlocBouton | undefined) : undefined;
        const contenu = (
          <SonCtx.Provider value={{ numero: n.numero, rubrique: numeroRubrique(i) }}>
            <ContenuBloc b={b} n={n} resoudre={resoudre} />
          </SonCtx.Provider>
        );
        return panneau ? (
          <section key={b.id || i} id={ancreBloc(numeroRubrique(i))} aria-labelledby={`rubrique-${i}`} className="onde-panneau scroll-mt-24 bg-accent text-accent-foreground mb-12 md:mb-16 print:mb-8 break-inside-avoid">
            <div className={`${container} py-10 sm:py-14`}>
              <Etiquette id={`rubrique-${i}`} numero={numeros[i]} rubrique={b.rubrique} panneau />
              <div className="mt-5">{contenu}</div>
              {bouton?.libelle && bouton.lien && lienSur(bouton.lien) && (
                <p id={ancreBloc(numeroRubrique(i + 1))} className="mt-8 scroll-mt-24">
                  <Lien href={bouton.lien} className="inline-flex items-center justify-center min-h-[48px] px-6 bg-encre text-background font-extrabold text-[16px] hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-encre">{bouton.libelle}</Lien>
                </p>
              )}
            </div>
          </section>
        ) : (
          <section key={b.id || i} id={ancreBloc(numeroRubrique(i))} aria-labelledby={`rubrique-${i}`} className={`${container} scroll-mt-24`}>
            <div className="border-t-[6px] border-encre pt-4 pb-12 md:pb-16 print:pb-8">
              <Etiquette id={`rubrique-${i}`} numero={numeros[i]} rubrique={b.rubrique} />
              <div className="mt-5">{contenu}</div>
            </div>
          </section>
        );
      })}
      <div className={`${container} pb-12 md:pb-16 print:pb-8`}>
        <div className="max-w-[860px] space-y-12 print:space-y-8">
          <EncartDepot />
          {!impression && (
            <aside aria-labelledby="avis-numero" className="print:hidden">
              <p id="avis-numero" className="text-[20px] sm:text-[22px] font-extrabold leading-tight">{AVIS_QUESTION}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {AVIS_CHOIX.map((c) => (
                  <Link key={c.valeur} to={lienAvis(n.id, c.valeur)} rel="nofollow" className={btnSecondary}>{c.libelle}</Link>
                ))}
              </div>
            </aside>
          )}
          <PiedNumero lienAbonnement={lienAbonnement} />
        </div>
      </div>
    </div>
  </article>
  </ImpressionCtx.Provider>
  );
};

export default NumeroVue;
