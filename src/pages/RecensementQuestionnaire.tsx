import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { ChoiceList, field, hintCls, labelCls, Req } from "@/components/adherer/fields";
import { btnPrimary, btnSecondary } from "@/lib/pds";
import { PAGES_SEO } from "@/lib/seo";
import {
  CHEMIN_QUESTIONNAIRE, CHEMIN_RECENSEMENT, ETAPES, GROUPES_REGIONS, MAX_COMMENTAIRE, MAX_RESEAU_NOM, REGIONS,
  aDejaRepondu, departementsDe, envoyerRecensement, garderBrouillon, lireBrouillon, marquerRepondu, relaisPropre,
  type Brouillon, type Question,
} from "@/lib/recensement";
import { useEtatRecensement } from "@/lib/recensementAdmin";
import { ChampPiege, ChoixUnique } from "@/components/recensement/champs";
import EcranFin, { SuitesFin } from "@/components/recensement/EcranFin";
import Partage from "@/components/recensement/Partage";
import MentionDonnees from "@/components/recensement/MentionDonnees";

const NB = ETAPES.length;
const OUI_NON = [{ v: "oui", l: "Oui" }, { v: "non", l: "Non" }] as const;
type Ecran = "questionnaire" | "fin" | "deja" | "comptee";

const texte = (b: Brouillon, k: string) => (typeof b[k] === "string" ? (b[k] as string) : "");
const liste = (b: Brouillon, k: string) => (Array.isArray(b[k]) ? (b[k] as string[]) : []);

/** Ce qui manque pour quitter une étape (seules Q1 et Q5 sont obligatoires). */
const manque = (etape: number, b: Brouillon): string =>
  etape === 1 && liste(b, "roles").length === 0 ? "Coche au moins un rôle pour continuer."
  : etape === 2 && !texte(b, "region") ? "Choisis ta région pour continuer."
  : "";

/** /recensement/questionnaire : le questionnaire anonyme du recensement, en 6 étapes, sans compte. */
const RecensementQuestionnaire = () => {
  const [params, setParams] = useSearchParams();
  const relais = relaisPropre(params.get("reseau"));
  const [b, setB] = useState<Brouillon>(lireBrouillon);
  const [ecran, setEcran] = useState<Ecran>(() => (aDejaRepondu() ? "deja" : "questionnaire"));
  const [piege, setPiege] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  // Questionnaire fermé depuis l'administration : le message de l'équipe remplace les questions (le serveur refuse aussi tout envoi).
  const { data: etat } = useEtatRecensement();
  const ferme = etat?.ouvert === false && ecran === "questionnaire";

  // L'étape est dans l'adresse : le bouton « retour » du navigateur ramène à l'étape précédente.
  const demandee = Math.trunc(Number(params.get("etape"))) || 0;
  const etape = texte(b, "deja") !== "non" ? 0
    : manque(1, b) ? Math.min(Math.max(demandee, 0), 1)
    : manque(2, b) ? Math.min(Math.max(demandee, 0), 2)
    : Math.min(Math.max(demandee, 0), NB);

  const set = (k: string, v: string | string[]) => {
    setErreur("");
    setB((p) => {
      const n = { ...p, [k]: v };
      if (k === "region") delete n.departement;
      garderBrouillon(n);
      return n;
    });
  };
  const aller = (n: number) => {
    setErreur("");
    setParams((p) => {
      const q = new URLSearchParams(p);
      if (n > 0) q.set("etape", String(n)); else q.delete("etape");
      return q;
    });
  };

  // Une adresse avec ?etape= ouverte avant d'avoir répondu « Non » à la question préalable : on repart du début.
  useEffect(() => {
    if (texte(b, "deja") !== "non" && params.has("etape")) {
      setParams((p) => { const q = new URLSearchParams(p); q.delete("etape"); return q; }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // À chaque changement d'écran ou d'étape : retour en haut et lecture du nouveau titre.
  const premier = useRef(true);
  useEffect(() => {
    if (premier.current) { premier.current = false; return; }
    const t = zone.current?.querySelector<HTMLElement>("[data-titre-etape]");
    window.scrollTo({ top: 0 });
    t?.focus({ preventScroll: true });
  }, [etape, ecran]);

  const commencer = () => {
    const deja = texte(b, "deja");
    if (!deja) return setErreur("Réponds à cette question pour commencer.");
    if (deja === "oui") return setEcran("comptee");
    aller(1);
  };
  const suivant = () => {
    const m = manque(etape, b);
    if (m) return setErreur(m);
    aller(etape + 1);
  };
  const envoyer = async () => {
    const { deja: _deja, ...donnees } = b;
    setEnvoi(true); setErreur("");
    const r = await envoyerRecensement("reponse", donnees, { reseau: relais, piege });
    setEnvoi(false);
    if (r.ok === false) return setErreur(r.erreur);
    marquerRepondu();
    setEcran("fin");
  };

  const aide = texte(b, "aide_publique");
  const deps = departementsDe(texte(b, "region"));

  const question = (q: Question) => {
    if (q.col === "aide_aupres" && (!aide || aide === "jamais")) return null;
    if (q.col === "region") return (
      <div key={q.col} className="space-y-6">
        <div>
          <label htmlFor="rc-region" className={labelCls}>{q.titre}<Req /></label>
          <select id="rc-region" value={texte(b, "region")} onChange={(e) => set("region", e.target.value)} className={field} required>
            <option value="">Choisir</option>
            {GROUPES_REGIONS.map((g) => (
              <optgroup key={g.groupe} label={g.l}>
                {REGIONS.filter((r) => r.groupe === g.groupe).map((r) => <option key={r.v} value={r.v}>{r.l}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        {deps.length > 0 && (
          <div>
            <label htmlFor="rc-departement" className={labelCls}>Ton département</label>
            <select id="rc-departement" value={texte(b, "departement")} onChange={(e) => set("departement", e.target.value)} className={field}>
              <option value="">Choisir</option>
              {deps.map(([code, nom]) => <option key={code} value={code}>{code} · {nom}</option>)}
            </select>
          </div>
        )}
      </div>
    );
    if (q.type === "un") return (
      <div key={q.col} className="space-y-4">
        <ChoixUnique legend={q.titre} options={q.choix} value={texte(b, q.col)} onChange={(v) => set(q.col, v)} requis={q.requis} />
        {q.col === "reseau_membre" && texte(b, "reseau_membre") === "oui" && (
          <div>
            <label htmlFor="rc-reseau-nom" className={labelCls}>Lequel ?</label>
            <input id="rc-reseau-nom" value={texte(b, "reseau_nom")} onChange={(e) => set("reseau_nom", e.target.value)} className={field} maxLength={MAX_RESEAU_NOM} />
          </div>
        )}
      </div>
    );
    return (
      <ChoiceList
        key={q.col}
        legend={`${q.titre}${q.requis ? " *" : ""}`}
        hint={q.max ? `${q.max} choix maximum.` : "Plusieurs choix possibles."}
        options={q.choix.map((c) => ({ value: c.v, label: c.l }))}
        selected={liste(b, q.col)}
        onChange={(v) => set(q.col, v)}
        max={q.max}
      />
    );
  };

  const commentaire = texte(b, "commentaire");

  return (
    <>
      <SEOHead title={PAGES_SEO.recensementQuestionnaire.title} description={PAGES_SEO.recensementQuestionnaire.description} path={CHEMIN_QUESTIONNAIRE} noindex />
      <Navbar />
      <main className="min-h-screen pt-16 md:pt-[76px] pb-20">
        <div ref={zone} className="mx-auto w-full max-w-[760px] px-5 sm:px-8 pt-10 md:pt-14">
          <p className="font-mono text-xs uppercase tracking-wide text-muted-foreground">On se compte · Le recensement du podcast indépendant</p>

          {ecran === "fin" && <div className="mt-4"><EcranFin relais={relais} /></div>}

          {(ecran === "deja" || ecran === "comptee") && (
            <div className="mt-4">
              <h1 className="title-page text-[44px] sm:text-[64px]" tabIndex={-1} data-titre-etape>
                {ecran === "deja" ? "Tu as déjà répondu, merci !" : "Merci, ta réponse est déjà comptée"}
              </h1>
              <p className="mt-5 text-[17px] max-w-[60ch]">Plus on est nombreux à répondre, plus on pèse. Fais passer le questionnaire à 3 podcasteur·euses que tu connais.</p>
              <div className="mt-8"><Partage relais={relais} /></div>
              {ecran === "deja" && <SuitesFin relais={relais} />}
            </div>
          )}

          {ferme && (
            <div className="mt-4" role="status">
              <h1 className="title-page text-[44px] sm:text-[64px]" tabIndex={-1} data-titre-etape>Le questionnaire est fermé</h1>
              <p className="mt-5 text-[19px] leading-relaxed max-w-[60ch]">{etat?.message}</p>
              <Link to={`${CHEMIN_RECENSEMENT}${relais ? `?reseau=${relais}` : ""}`} className={`${btnSecondary} mt-8`}>Voir la page du recensement</Link>
            </div>
          )}

          {!ferme && ecran === "questionnaire" && etape === 0 && (
            <div className="mt-4">
              <h1 className="title-page text-[52px] sm:text-[80px]" tabIndex={-1} data-titre-etape>On se compte</h1>
              <div className="mt-6 space-y-4 text-[17px] leading-relaxed max-w-[62ch]">
                <p className="text-[21px] font-bold leading-snug">Tu recevras les résultats en premier.</p>
                <p>Personne ne sait combien nous sommes, qui nous sommes ni de quoi nous vivons. En 8-9 minutes, tu aides à rendre visibles les producteurs et productrices de podcasts, en région comme partout en France.</p>
                <p>Le questionnaire est anonyme. Une seule réponse par personne.</p>
              </div>
              <div className="mt-8 border-2 border-encre bg-surface p-5 sm:p-6">
                <ChoixUnique legend="As-tu déjà répondu à ce questionnaire via un autre lien ?" options={OUI_NON} value={texte(b, "deja")} onChange={(v) => set("deja", v)} requis />
                {erreur && <p role="alert" className="mt-4 text-[15px] font-bold text-destructive">{erreur}</p>}
                <button type="button" onClick={commencer} className={`${btnPrimary} mt-6 w-full sm:w-auto`}>Commencer</button>
              </div>
            </div>
          )}

          {!ferme && ecran === "questionnaire" && etape > 0 && (
            <form className="relative mt-4" noValidate onSubmit={(e) => { e.preventDefault(); if (etape === NB) envoyer(); else suivant(); }}>
              <div
                role="progressbar"
                aria-label="Avancement du questionnaire"
                aria-valuemin={1}
                aria-valuemax={NB}
                aria-valuenow={etape}
                aria-valuetext={`Étape ${etape} sur ${NB}`}
                className="h-2 bg-filet"
              >
                <div className="h-full bg-primary motion-safe:transition-[width] motion-safe:duration-300" style={{ width: `${(etape / NB) * 100}%` }} />
              </div>
              <p className="mt-3 font-mono text-sm text-muted-foreground">Étape {etape} sur {NB}</p>
              <h1 className="title-section text-[36px] sm:text-[48px] mt-1" tabIndex={-1} data-titre-etape>{ETAPES[etape - 1].titre}</h1>

              <div className="mt-8 space-y-9">
                {ETAPES[etape - 1].questions.map(question)}
                {etape === NB && (
                  <div>
                    <label htmlFor="rc-commentaire" className={labelCls}>Ce que tu veux ajouter</label>
                    <textarea
                      id="rc-commentaire"
                      value={commentaire}
                      onChange={(e) => set("commentaire", e.target.value)}
                      maxLength={MAX_COMMENTAIRE}
                      className={`${field} min-h-[140px] py-3 resize-y`}
                      aria-describedby="rc-commentaire-compte"
                    />
                    <p id="rc-commentaire-compte" className={`${hintCls} font-mono`}>Facultatif · {commentaire.length}/{MAX_COMMENTAIRE} caractères</p>
                  </div>
                )}
              </div>

              <ChampPiege value={piege} onChange={setPiege} />
              {erreur && <p role="alert" className="mt-6 text-[15px] font-bold text-destructive">{erreur}</p>}
              <div className="mt-8 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
                <button type="button" onClick={() => aller(etape - 1)} className={btnSecondary}>Précédent</button>
                <button type="submit" disabled={envoi} className={btnPrimary}>
                  {etape === NB ? (envoi ? "Envoi en cours…" : "Envoyer ma réponse") : "Suivant"}
                </button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground"><span aria-hidden>*</span> Question obligatoire. Toutes les autres sont facultatives.</p>
            </form>
          )}

          <MentionDonnees />
        </div>
      </main>
      <Footer />
    </>
  );
};

export default RecensementQuestionnaire;
