import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { field, hintCls, labelCls, Req } from "@/components/adherer/fields";
import { btnPrimary, linkUnderline } from "@/lib/pds";
import { PAGES } from "@/lib/seo";
import {
  CONSENTEMENT_RESULTATS, CONSENTEMENT_VISIBLE, GROUPES_REGIONS, REGIONS, envoyerRecensement,
  nettoyerResultats, nettoyerVisible, type Orientation,
} from "@/lib/recensement";
import { ChampPiege } from "./champs";

const Accord = ({ id, checked, onChange, children }: { id: string; checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) => (
  <label htmlFor={id} className="flex items-start gap-3 text-[15px] cursor-pointer">
    <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-5 w-5 accent-accent shrink-0" required />
    <span>{children}<Req /></span>
  </label>
);

const Erreur = ({ children }: { children: string }) => (children ? <p role="alert" className="text-[15px] font-bold text-destructive">{children}</p> : null);

/** Message après « Être visible », selon la région. */
const SuiteVisible = ({ o }: { o: Orientation }) => (
  <div role="status" className="space-y-4">
    <p className="title-section text-[24px]">C'est envoyé.</p>
    <p className="text-[15px]">L'équipe relit chaque fiche avant d'afficher le nom du podcast, sa région et son lien d'écoute. Tes coordonnées ne sont jamais publiées.</p>
    {o.orientation === "pds" && (
      <>
        <p className="text-[17px] font-bold">Rejoins les Podcasteur·euses du Sud pour avoir ta fiche complète dans notre annuaire</p>
        <Link to={PAGES.adherer} className={btnPrimary}>Adhérer</Link>
      </>
    )}
    {o.orientation === "outremer" && (
      <p className="text-[17px] font-bold">
        Rejoins Les Podcasts des Outre-mer
        {o.reseau_lien && <>{" : "}<a href={o.reseau_lien} target="_blank" rel="noopener noreferrer" className={linkUnderline}>voir leur site</a></>}
      </p>
    )}
    {o.orientation === "reseau" && (
      <p className="text-[17px] font-bold">
        Ton contact sera transmis à {o.reseau_nom}
        {o.reseau_lien && <>{" : "}<a href={o.reseau_lien} target="_blank" rel="noopener noreferrer" className={linkUnderline}>voir leur site</a></>}
      </p>
    )}
    {o.orientation === "aucun" && (
      <p className="text-[17px] font-bold">Aucun réseau partenaire dans ta région pour l'instant. On garde ton contact et on te tient au courant.</p>
    )}
  </div>
);

const VIDE = { nom: "", nom_podcast: "", lien_ecoute: "", region: "", email: "", telephone: "" };

/** « Être visible dans le réseau de ma région » : formulaire à part, jamais relié à la réponse anonyme. */
export const FormVisible = () => {
  const id = useId();
  const [f, setF] = useState(VIDE);
  const [accord, setAccord] = useState(false);
  const [piege, setPiege] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [suite, setSuite] = useState<Orientation | null>(null);
  const set = (k: keyof typeof VIDE) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const propre = nettoyerVisible({ ...f, consentement: accord });
    if (propre.ok === false) return setErreur(propre.erreur);
    setErreur(""); setEnvoi(true);
    const r = await envoyerRecensement("visible", { ...f, consentement: true }, { piege });
    setEnvoi(false);
    if (r.ok === false) return setErreur(r.erreur);
    setSuite(r.orientation ?? { orientation: "aucun", reseau_nom: null, reseau_lien: null });
  };

  if (suite) return <SuiteVisible o={suite} />;
  return (
    <form onSubmit={envoyer} noValidate className="relative space-y-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor={`${id}-nom`} className={labelCls}>Ton nom<Req /></label>
          <input id={`${id}-nom`} value={f.nom} onChange={set("nom")} className={field} maxLength={120} autoComplete="name" required />
        </div>
        <div>
          <label htmlFor={`${id}-podcast`} className={labelCls}>Nom du podcast<Req /></label>
          <input id={`${id}-podcast`} value={f.nom_podcast} onChange={set("nom_podcast")} className={field} maxLength={160} required />
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-lien`} className={labelCls}>Lien d'écoute<Req /></label>
        <input id={`${id}-lien`} type="url" inputMode="url" value={f.lien_ecoute} onChange={set("lien_ecoute")} className={field} maxLength={500} placeholder="https://" required />
      </div>
      <div>
        <label htmlFor={`${id}-region`} className={labelCls}>Région<Req /></label>
        <select id={`${id}-region`} value={f.region} onChange={set("region")} className={field} required>
          <option value="">Choisir</option>
          {GROUPES_REGIONS.map((g) => (
            <optgroup key={g.groupe} label={g.l}>
              {REGIONS.filter((r) => r.groupe === g.groupe).map((r) => <option key={r.v} value={r.v}>{r.l}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor={`${id}-email`} className={labelCls}>E-mail<Req /></label>
          <input id={`${id}-email`} type="email" value={f.email} onChange={set("email")} className={field} maxLength={255} autoComplete="email" required />
        </div>
        <div>
          <label htmlFor={`${id}-tel`} className={labelCls}>Téléphone</label>
          <input id={`${id}-tel`} type="tel" value={f.telephone} onChange={set("telephone")} className={field} maxLength={30} autoComplete="tel" />
          <p className={hintCls}>Facultatif.</p>
        </div>
      </div>
      <ChampPiege value={piege} onChange={setPiege} />
      <Accord id={`${id}-accord`} checked={accord} onChange={setAccord}>{CONSENTEMENT_VISIBLE}</Accord>
      <Erreur>{erreur}</Erreur>
      <button type="submit" disabled={envoi} className={`${btnPrimary} w-full sm:w-auto`}>{envoi ? "Envoi en cours…" : "Envoyer"}</button>
    </form>
  );
};

/** « Recevoir les résultats » : une adresse et un accord, rangés à part des réponses. */
export const FormResultats = () => {
  const id = useId();
  const [email, setEmail] = useState("");
  const [accord, setAccord] = useState(false);
  const [piege, setPiege] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [fait, setFait] = useState(false);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const propre = nettoyerResultats({ email, consentement: accord });
    if (propre.ok === false) return setErreur(propre.erreur);
    setErreur(""); setEnvoi(true);
    const r = await envoyerRecensement("resultats", { email, consentement: true }, { piege });
    setEnvoi(false);
    if (r.ok === false) return setErreur(r.erreur);
    setFait(true);
  };

  if (fait) return <p role="status" className="text-[17px] font-bold">C'est noté : tu recevras les résultats à cette adresse.</p>;
  return (
    <form onSubmit={envoyer} noValidate className="relative space-y-5">
      <div>
        <label htmlFor={`${id}-email`} className={labelCls}>E-mail<Req /></label>
        <input id={`${id}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} maxLength={255} autoComplete="email" required />
      </div>
      <ChampPiege value={piege} onChange={setPiege} />
      <Accord id={`${id}-accord`} checked={accord} onChange={setAccord}>{CONSENTEMENT_RESULTATS}</Accord>
      <Erreur>{erreur}</Erreur>
      <button type="submit" disabled={envoi} className={`${btnPrimary} w-full sm:w-auto`}>{envoi ? "Envoi en cours…" : "Recevoir les résultats"}</button>
    </form>
  );
};
