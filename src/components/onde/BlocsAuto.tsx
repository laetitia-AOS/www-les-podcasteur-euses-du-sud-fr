// Affichage des blocs automatiques de L'Onde du Sud (page publique, aperçu et PDF), au gabarit « magazine » :
// cartes d'événement à bandeau noir, carte « À l'écoute » avec la grande pochette, cartes des podcasts du réseau, grille des nouveaux membres.
import { useState, type ImgHTMLAttributes } from "react";
import { Link } from "react-router-dom";
import { Globe } from "lucide-react";
import TexteRiche from "@/components/onde/TexteRiche";
import BoutonEcoute, { type Resoudre } from "@/components/onde/BoutonEcoute";
import { QrEcoute, useImpression } from "@/components/onde/impressionOnde";
import { eventHref } from "@/components/agenda/EventRow";
import { cityFromAddress, isOnline, useHomeProfiles } from "@/components/home/useHomeData";
import { dateParis, horairesParis, readableTitle } from "@/lib/events";
import { plageDatesOnde, minuitParis } from "../../../supabase/functions/_shared/onde-gabarit";
import { ficheHref } from "@/lib/seo";
import { aUnPodcast, cleanCity, formatName, fullName, linkUnderline, titreFiche } from "@/lib/pds";
import { origineEvenement, useEvenementsChoisis, useNouveauxMembres, usePodcastChoisi, usePodcastsChoisis } from "@/lib/ondeBlocs";
import { invitesEvenement, type FicheInvite } from "../../../supabase/functions/_shared/invites";
import { TITRE_INVITES, estRendezVousPds, imageLegere, lienHttps, villeEvenement } from "@/lib/onde";
import type { BlocAudio, BlocEvenements, BlocNouveauxMembres, BlocPodcast, BlocPodcastsReseau, NumeroOnde } from "@/lib/onde";

const Attente = () => <p className="text-muted-foreground" aria-busy="true">Chargement…</p>;

/** Titre d'un bloc : capitales condensées. */
export const titreBloc = "title-section uppercase text-[34px] sm:text-[46px] lg:text-[52px] break-words";
/** Texte courant d'un bloc. */
export const texteBloc = "text-[17px] leading-relaxed max-w-[68ch]";
const lienCarte = "font-bold underline decoration-2 underline-offset-4 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * Pochette ou photo de profil servie en version réduite par le stockage (les originaux pèsent parfois plusieurs Mo) ;
 * si la version réduite ne vient pas, l'image d'origine est affichée.
 */
export const ImageLegere = ({ src, largeur, hauteur, alt, ...rest }: { src: string; largeur: number; hauteur?: number } & Omit<ImgHTMLAttributes<HTMLImageElement>, "src">) => {
  const [origine, setOrigine] = useState(false);
  const leger = imageLegere(src, largeur, hauteur);
  return <img {...rest} alt={alt ?? ""} src={!origine && leger ? leger : src} onError={() => { if (leger && !origine) setOrigine(true); }} />;
};

/** « Ce qu'on écoutera ensemble » : podcasts invités de l'événement, relus dans l'agenda à chaque affichage. */
const InvitesEvenement = ({ invites, fiches, titreEvt }: { invites: unknown; fiches: FicheInvite[]; titreEvt: string }) => {
  const liste = invitesEvenement(invites, fiches);
  if (!liste.length) return null;
  return (
    <div>
      <p className="font-mono text-[12px] uppercase tracking-[0.08em] font-semibold text-muted-foreground">{TITRE_INVITES}</p>
      <ol className="mt-3 grid gap-3" aria-label={`${TITRE_INVITES} à ${titreEvt}`}>
        {liste.map((p) => {
          const nom = p.podcast || formatName(p.createur);
          const qui = p.podcast && p.createur ? formatName(p.createur) : "";
          const href = p.fiche ? ficheHref(p.fiche as Parameters<typeof ficheHref>[0]) : null;
          const titre = href
            ? <Link to={href} className="hover:underline underline-offset-4">{nom}</Link>
            : p.lienEcoute
              ? <a href={p.lienEcoute} target="_blank" rel="noopener noreferrer" className="hover:underline underline-offset-4">{nom}<span className="sr-only"> (nouvel onglet)</span></a>
              : nom;
          return (
            <li key={p.rang} className="flex items-center gap-3 min-w-0">
              <span className="font-mono text-[13px] font-bold text-primary w-4 shrink-0" aria-hidden>{p.rang}</span>
              {p.vignette
                ? <ImageLegere src={p.vignette} largeur={56} hauteur={56} loading="lazy" className="w-14 h-14 shrink-0 object-cover border-2 border-encre" />
                : <span className="w-14 h-14 shrink-0 bg-primary border-2 border-encre" aria-hidden />}
              <span className="min-w-0">
                <span className="sr-only">{p.rang}. </span>
                <span className="block font-bold leading-tight">{titre}</span>
                {qui && <span className="block text-sm text-muted-foreground">{qui}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

/** « MERCREDI 9 DÉCEMBRE · 18h30–21h30 » (ou « Du 19 au 20 juin 2026 » sur plusieurs jours), heure de Paris. */
const quandCarte = (debut: string, fin?: string | null) =>
  plageDatesOnde(debut, fin) || `${dateParis(debut, { weekday: "long", day: "numeric", month: "long" })}${minuitParis(debut) ? "" : ` · ${horairesParis(debut, fin)}`}`;

/** Événements : cartes à bandeau noir (date en orange, ville ou titre en grand, lieu), invités, « Je m'inscris » pour les rendez-vous de l'association. */
export const VueEvenements = ({ b }: { b: BlocEvenements }) => {
  const { data, isLoading } = useEvenementsChoisis(b.evenements);
  const { data: fiches = [] } = useHomeProfiles();
  if (!b.evenements.length) return null;
  const evts = data || [];
  return (
    <div className="space-y-6">
      {b.titre && <h2 className={titreBloc}>{b.titre}</h2>}
      {b.texte && <TexteRiche texte={b.texte} className={texteBloc} />}
      {isLoading ? <Attente /> : !evts.length ? (
        <p className="text-muted-foreground">Ces rendez-vous ne sont plus à l'agenda. <Link to="/agenda" className={linkUnderline}>Voir l'agenda</Link></p>
      ) : (
        <ul className={`grid gap-5 ${evts.length > 1 ? "md:grid-cols-2" : "max-w-[640px]"}`}>
          {evts.map((e) => {
            const titre = readableTitle(e.titre);
            const ville = villeEvenement(e) || cityFromAddress(e.adresse);
            const pds = estRendezVousPds(e);
            const lieu = isOnline(e) ? "En ligne" : (e.lieu || "").trim();
            const origine = origineEvenement(e);
            const aInvites = invitesEvenement(e.podcasts_invites, fiches).length > 0;
            const format = !aInvites ? (e.sous_titre || "").trim() : "";
            return (
              <li key={e.id} className="border-2 border-encre bg-surface flex flex-col break-inside-avoid">
                <div className="bg-encre text-background p-4 sm:p-5">
                  <p className="font-mono text-[12px] sm:text-[13px] uppercase tracking-[0.06em] font-semibold text-accent">
                    <time dateTime={e.date_debut}>{quandCarte(e.date_debut, e.date_fin)}</time>
                  </p>
                  <h3 className="title-section uppercase text-[30px] sm:text-[40px] mt-2 text-background break-words">
                    <Link to={eventHref(e)} className="hover:underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">{ville || titre}</Link>
                  </h3>
                  {(ville || lieu) && (
                    <p className="font-mono text-[12px] sm:text-[13px] mt-3 text-background/80">
                      {isOnline(e) && <Globe className="inline w-3.5 h-3.5 mr-1 -mt-0.5" aria-hidden />}
                      {[ville ? titre : "", lieu].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                {(origine || aInvites || format) && (
                  <div className="p-4 sm:p-5 space-y-3">
                    {origine && <p className="text-sm font-bold text-accent-text">{origine}</p>}
                    <InvitesEvenement invites={e.podcasts_invites} fiches={fiches} titreEvt={titre} />
                    {format && <div>
                      <p className="font-mono text-[12px] uppercase font-semibold text-muted-foreground">LE FORMAT DE LA SOIRÉE</p>
                      <p className="mt-3 text-[15px] leading-relaxed text-encre">{format}</p>
                    </div>}
                  </div>
                )}
                {pds && e.inscription_activee ? (
                  <Link to={eventHref(e)} className="mt-auto block bg-primary text-primary-foreground hover:bg-primary-hover px-4 sm:px-5 py-3.5 font-extrabold text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                    Je m'inscris{ville ? ` à ${ville}` : ""} →<span className="sr-only"> : {titre}</span>
                  </Link>
                ) : (
                  <Link to={eventHref(e)} className={`mt-auto block border-t-2 border-encre px-4 sm:px-5 py-3.5 text-[15px] ${lienCarte}`}>
                    Voir l'événement →<span className="sr-only"> : {titre}</span>
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/** « Pour aller plus loin » : une ligne sous le podcast (texte court + lien https ; adresse en clair dans le PDF). */
const PlusLoin = ({ b }: { b: BlocPodcast }) => {
  const impression = useImpression();
  const lien = (b.plus_loin_lien || "").trim();
  const texte = (b.plus_loin_texte || "").trim();
  if (!texte && !lienHttps(lien)) return null;
  const libelle = texte || lien.replace(/^https:\/\//, "");
  return (
    <p className="text-[15px] border-l-4 border-accent pl-3">
      <span className="font-bold">Pour aller plus loin : </span>
      {lienHttps(lien) && !impression ? (
        <a href={lien} target="_blank" rel="noopener noreferrer" className={linkUnderline}>{libelle} →<span className="sr-only"> (nouvel onglet)</span></a>
      ) : (
        <>{libelle}{lienHttps(lien) && texte ? <span className="font-mono text-[13px] break-all"> {lien.replace(/^https:\/\//, "")}</span> : null}</>
      )}
    </p>
  );
};

const boutonCarte = "inline-flex items-center justify-center min-h-[44px] px-5 font-bold text-[15px] leading-none";

/** « À l'écoute » : carte en deux colonnes (texte à gauche, grande pochette à droite), une colonne sur téléphone. */
export const VuePodcast = ({ b, n, resoudre }: { b: BlocPodcast; n: NumeroOnde; resoudre: Resoudre }) => {
  const { data: p, isLoading } = usePodcastChoisi(b.podcast_id || undefined);
  const impression = useImpression();
  if (b.podcast_id && isLoading) return <Attente />;
  const nomPodcast = p ? titreFiche(p) : "";
  const createur = p ? fullName(p.prenom, p.nom) : "";
  const ville = p ? cleanCity(p.city_name) : "";
  const href = p ? ficheHref(p) : "";
  const ecoute = p && lienHttps((p.lien_ecoute || "").trim()) ? (p.lien_ecoute || "").trim() : null;
  const extrait: BlocAudio | undefined = b.url
    ? { id: b.id, type: "audio", url: b.url, titre: b.titre || (nomPodcast ? `Extrait de ${nomPodcast}` : "Extrait"), podcast: nomPodcast, createur, lien: href }
    : undefined;
  return (
    <div className={`border-2 border-encre bg-surface break-inside-avoid ${p ? "grid md:grid-cols-[minmax(0,1fr)_minmax(0,400px)]" : ""}`}>
      {p && (
        <Link to={href} className="block md:order-last border-b-2 md:border-b-0 md:border-l-2 border-encre" tabIndex={-1} aria-hidden>
          {p.vignette_url
            ? <ImageLegere src={p.vignette_url} largeur={400} hauteur={400} loading="lazy" className="block w-full aspect-square object-cover" />
            : <span className="block w-full aspect-square bg-primary" />}
        </Link>
      )}
      <div className="p-5 sm:p-8 space-y-5 min-w-0">
        {p && (
          <div>
            <h2 className={titreBloc}>{nomPodcast}</h2>
            {(createur || ville) && <p className="font-mono text-[13px] uppercase tracking-[0.06em] mt-3">{[createur, ville].filter(Boolean).join(" · ")}</p>}
          </div>
        )}
        {b.texte && <TexteRiche texte={b.texte} className="text-[17px] leading-relaxed" />}
        {extrait && impression && <QrEcoute libelle={extrait.titre || "Écouter l'extrait"} />}
        {extrait && !impression && (
          <div className="flex items-center gap-4">
            <BoutonEcoute n={n} extrait={extrait} resoudre={resoudre} label={extrait.titre || "extrait"} />
            <p className="font-bold leading-snug">{extrait.titre}</p>
          </div>
        )}
        <PlusLoin b={b} />
        {p && (
          <div className="flex flex-wrap gap-3">
            {ecoute && !impression && (
              <a href={ecoute} target="_blank" rel="noopener noreferrer" className={`${boutonCarte} bg-primary text-primary-foreground hover:bg-primary-hover`}>
                Écouter<span className="sr-only"> {nomPodcast} (nouvel onglet)</span>
              </a>
            )}
            <Link to={href} className={`${boutonCarte} border-2 border-encre hover:bg-encre hover:text-surface`}>
              Voir sa fiche<span className="sr-only"> : {nomPodcast}</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

/** « Podcasts du réseau » : une carte par fiche visible de l'annuaire (pochette de 96 px, nom, créateur·ice, ville, texte court, « Réécouter »). */
export const VuePodcastsReseau = ({ b }: { b: BlocPodcastsReseau }) => {
  const { data, isLoading } = usePodcastsChoisis(b.podcasts.map((p) => p.podcast_id));
  const impression = useImpression();
  // Dans l'ordre choisi par l'éditeur·ice ; une fiche qui n'est plus visible n'apparaît pas
  const cartes = b.podcasts.map((x) => ({ x, p: (data || []).find((p) => p.id === x.podcast_id) })).filter((c) => !!c.p);
  return (
    <div className="space-y-6">
      {b.titre && <h2 className={titreBloc}>{b.titre}</h2>}
      {b.texte && <TexteRiche texte={b.texte} className={texteBloc} />}
      {b.podcasts.length > 0 && isLoading ? <Attente /> : cartes.length > 0 && (
        <ul className={`grid gap-4 ${cartes.length > 1 ? "md:grid-cols-2" : "max-w-[640px]"}`}>
          {cartes.map(({ x, p }) => {
            if (!p) return null;
            const nom = titreFiche(p);
            const qui = [fullName(p.prenom, p.nom), cleanCity(p.city_name)].filter((v) => v && v !== nom).join(" · ");
            const href = ficheHref(p);
            const lien = lienHttps((x.lien || "").trim()) ? (x.lien || "").trim() : null;
            return (
              <li key={x.podcast_id} className="border-2 border-encre bg-surface p-4 flex gap-4 break-inside-avoid">
                {p.vignette_url
                  ? <ImageLegere src={p.vignette_url} largeur={96} hauteur={96} loading="lazy" className="w-24 h-24 shrink-0 object-cover border-2 border-encre" />
                  : <span className="w-24 h-24 shrink-0 bg-primary border-2 border-encre" aria-hidden />}
                <div className="min-w-0 space-y-1.5">
                  <h3 className="font-bold text-[19px] leading-tight [font-stretch:100%] tracking-normal">
                    <Link to={href} className={lienCarte}>{nom}</Link>
                  </h3>
                  {qui && <p className="text-sm text-muted-foreground">{qui}</p>}
                  {x.texte && <p className="text-[15px] leading-snug">{x.texte}</p>}
                  {lien && (impression ? (
                    <p className="font-mono text-[12px] break-all">Réécouter : {lien.replace(/^https:\/\//, "")}</p>
                  ) : (
                    <a href={lien} target="_blank" rel="noopener noreferrer" className={`${linkUnderline} text-[15px] inline-flex items-center min-h-[44px]`}>
                      Réécouter →<span className="sr-only"> {nom} (nouvel onglet)</span>
                    </a>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/** Nouveaux membres : grille de cartes (photo ou initiales, nom qui ouvre la fiche, podcast, ville). */
export const VueNouveauxMembres = ({ b, n }: { b: BlocNouveauxMembres; n: NumeroOnde }) => {
  const { data, isLoading } = useNouveauxMembres(n.id, b.id);
  if (isLoading) return <Attente />;
  const cartes = data || [];
  if (!cartes.length) return <p className="text-muted-foreground">Pas de nouvelle fiche à présenter ce mois-ci : rendez-vous dans le prochain numéro.</p>;
  return (
    <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {cartes.map((c) => {
        const nom = fullName(c.prenom, c.nom) || titreFiche(c);
        const ville = cleanCity(c.ville);
        const href = ficheHref(c);
        const initiales = `${formatName(c.prenom).charAt(0)}${formatName(c.nom).charAt(0)}`.toUpperCase() || "·";
        const profil = (c.photo_url || "").trim();
        const image = profil || c.vignette_url;
        return (
          <li key={c.id} className="border-2 border-encre bg-surface flex flex-col break-inside-avoid">
            {image
              ? <ImageLegere src={image} largeur={300} hauteur={300} alt={profil ? nom : `Pochette de ${titreFiche(c)}`} loading="lazy" className="block w-full aspect-square object-cover border-b-2 border-encre" />
              : <span aria-hidden className="flex w-full aspect-square items-center justify-center bg-primary text-primary-foreground border-b-2 border-encre title-section text-[56px] select-none">{initiales}</span>}
            <div className="p-3 sm:p-4 flex flex-col gap-1.5 grow min-w-0">
              <h3 className="font-bold text-[17px] sm:text-[18px] leading-tight [font-stretch:100%] tracking-normal break-words">
                <Link to={href} className={lienCarte}>{nom}</Link>
              </h3>
              {aUnPodcast(c) && <p className="text-[15px] leading-snug break-words">{c.nom_podcast!.trim()}</p>}
              {ville && <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-muted-foreground">{ville}</p>}
              <Link to={href} className={`${linkUnderline} text-[15px] mt-auto inline-flex items-center min-h-[44px]`}>
                Voir sa fiche<span className="sr-only"> : {nom}</span>
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
};
