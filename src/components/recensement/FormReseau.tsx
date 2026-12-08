import { useId, useState } from "react";
import { ChoiceList, field, hintCls, labelCls, Req } from "@/components/adherer/fields";
import { btnPrimary } from "@/lib/pds";
import { GROUPES_REGIONS, REGIONS, envoyerRecensement, nettoyerReseau } from "@/lib/recensement";
import { ChampPiege, ChoixUnique } from "./champs";

const RELATIONS = [{ v: "anime", l: "Je l'anime" }, { v: "connait", l: "Je le connais" }] as const;
const PORTEES = [{ v: "regionale", l: "Une ou plusieurs régions" }, { v: "nationale", l: "France entière" }] as const;
const VIDE = { nom: "", ville: "", lien: "", contact_nom: "", contact_email: "", contact_telephone: "" };

/** « Ajoute ton réseau » : enregistré en attente, rien n'est affiché avant la relecture de l'équipe. */
const FormReseau = () => {
  const id = useId();
  const [f, setF] = useState(VIDE);
  const [regions, setRegions] = useState<string[]>([]);
  const [portee, setPortee] = useState("regionale");
  const [relation, setRelation] = useState("");
  const [piege, setPiege] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [fait, setFait] = useState(false);
  const set = (k: keyof typeof VIDE) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const donnees = { ...f, portee, regions, relation };
    const propre = nettoyerReseau(donnees);
    if (propre.ok === false) return setErreur(propre.erreur);
    setErreur(""); setEnvoi(true);
    const r = await envoyerRecensement("reseau", propre.donnees, { piege });
    setEnvoi(false);
    if (r.ok === false) return setErreur(r.erreur);
    setFait(true);
  };

  if (fait) {
    return (
      <div role="status" className="space-y-2">
        <p className="title-section text-[24px]">C'est envoyé.</p>
        <p className="text-[15px]">L'équipe relit chaque réseau avant de l'afficher sur cette page.{relation === "anime" ? " Nous te recontactons pour devenir partenaire." : ""}</p>
      </div>
    );
  }
  return (
    <form onSubmit={envoyer} noValidate className="relative space-y-6">
      <div>
        <label htmlFor={`${id}-nom`} className={labelCls}>Nom du réseau<Req /></label>
        <input id={`${id}-nom`} value={f.nom} onChange={set("nom")} className={field} maxLength={160} required />
      </div>
      <ChoixUnique legend="Le réseau couvre" options={PORTEES} value={portee} onChange={setPortee} requis />
      {portee === "regionale" && GROUPES_REGIONS.map((g, i) => (
        <ChoiceList
          key={g.groupe}
          legend={i === 0 ? `Région(s) couverte(s) * — ${g.l}` : g.l}
          options={REGIONS.filter((r) => r.groupe === g.groupe).map((r) => ({ value: r.v, label: r.l }))}
          selected={regions}
          onChange={setRegions}
        />
      ))}
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor={`${id}-ville`} className={labelCls}>Ville</label>
          <input id={`${id}-ville`} value={f.ville} onChange={set("ville")} className={field} maxLength={120} aria-describedby={`${id}-ville-aide`} />
          <p id={`${id}-ville-aide`} className={hintCls}>Facultatif.</p>
        </div>
        <div>
          <label htmlFor={`${id}-lien`} className={labelCls}>Lien<Req /></label>
          <input id={`${id}-lien`} type="url" inputMode="url" value={f.lien} onChange={set("lien")} className={field} maxLength={500} placeholder="https://" aria-describedby={`${id}-lien-aide`} required />
          <p id={`${id}-lien-aide`} className={hintCls}>Site, Instagram ou LinkedIn.</p>
        </div>
      </div>
      <ChoixUnique legend="Ton lien avec ce réseau" options={RELATIONS} value={relation} onChange={setRelation} requis />
      {relation === "anime" && (
        <fieldset className="space-y-5">
          <legend className={labelCls}>Ton contact</legend>
          <p className={`${hintCls} !mt-0`}>Pour te recontacter. Il n'est jamais affiché sur le site.</p>
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor={`${id}-cnom`} className={labelCls}>Ton nom<Req /></label>
              <input id={`${id}-cnom`} value={f.contact_nom} onChange={set("contact_nom")} className={field} maxLength={120} autoComplete="name" required />
            </div>
            <div>
              <label htmlFor={`${id}-cemail`} className={labelCls}>E-mail<Req /></label>
              <input id={`${id}-cemail`} type="email" value={f.contact_email} onChange={set("contact_email")} className={field} maxLength={255} autoComplete="email" required />
            </div>
          </div>
          <div className="sm:max-w-[50%] sm:pr-2.5">
            <label htmlFor={`${id}-ctel`} className={labelCls}>Téléphone</label>
            <input id={`${id}-ctel`} type="tel" value={f.contact_telephone} onChange={set("contact_telephone")} className={field} maxLength={30} autoComplete="tel" />
            <p className={hintCls}>Facultatif.</p>
          </div>
        </fieldset>
      )}
      <ChampPiege value={piege} onChange={setPiege} />
      {erreur && <p role="alert" className="text-[15px] font-bold text-destructive">{erreur}</p>}
      <button type="submit" disabled={envoi} className={`${btnPrimary} w-full sm:w-auto`}>{envoi ? "Envoi en cours…" : "Envoyer le réseau"}</button>
    </form>
  );
};

export default FormReseau;
