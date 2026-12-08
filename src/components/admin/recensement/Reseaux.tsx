import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, ExternalLink, Loader2, Plus, QrCode, Upload, X } from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { btnPrimary, btnSecondary } from "@/lib/pds";
import { GROUPES_REGIONS, REGIONS } from "@/lib/recensement";
import { couvertureReseau } from "@/lib/recensementVitrine";
import {
  CLE_RESEAUX, ROLES_RESEAU, STATUTS_RESEAU, TYPES_LOGO_RESEAU, aLienDiffusion, envoyerLogoReseau, lienDiffusion, useReseauxAdmin,
  type ReseauAdmin, type RoleReseau, type StatutReseau,
} from "@/lib/recensementAdmin";
import { champ, messageAdmin, pastille } from "./commun";

type Form = {
  nom: string; portee: "regionale" | "nationale"; regions: string[]; ville: string; lien: string; role: RoleReseau; statut: StatutReseau; charte: string;
  contact_nom: string; contact_email: string; contact_telephone: string;
};
const VIDE: Form = { nom: "", portee: "regionale", regions: [], ville: "", lien: "", role: "signale", statut: "signale", charte: "", contact_nom: "", contact_email: "", contact_telephone: "" };
const versForm = (r: ReseauAdmin): Form => ({
  nom: r.nom, portee: r.portee === "nationale" ? "nationale" : "regionale", regions: r.regions, ville: r.ville || "", lien: r.lien || "", role: r.role, statut: r.statut, charte: (r.charte_acceptee_le || "").slice(0, 10),
  contact_nom: r.contact_nom || "", contact_email: r.contact_email || "", contact_telephone: r.contact_telephone || "",
});
const btnPetit =
  "inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 text-sm font-bold border-2 border-encre bg-transparent hover:bg-encre hover:text-surface disabled:opacity-50 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const logoSur = (logo?: string | null) => (logo && (/^\/[^/]/.test(logo) || /^https:\/\//.test(logo)) ? logo : null);

type Edition = { id: string | null; form: Form; titre: string; logo: string | null };

/** Réseaux de podcasteurs : validation, partenariat, lien de diffusion et QR code. Toute écriture passe par la base, qui vérifie le rôle admin. */
const Reseaux = () => {
  const qc = useQueryClient();
  const { data: reseaux = [], isLoading, isError } = useReseauxAdmin();
  const [edition, setEdition] = useState<Edition | null>(null);
  const [fichier, setFichier] = useState<File | null>(null);
  const champFichier = useRef<HTMLInputElement>(null);

  const rafraichir = () => {
    qc.invalidateQueries({ queryKey: CLE_RESEAUX });
    qc.invalidateQueries({ queryKey: ["recensement", "reseaux"] });
  };

  const enregistrer = useMutation({
    mutationFn: async ({ id, form, logo }: { id: string | null; form: Form; logo?: File | null }) => {
      const { data, error } = await supabase.rpc("recensement_admin_reseau", { _id: id, _d: form });
      if (error) throw error;
      if (logo && typeof data === "string") {
        const r = await envoyerLogoReseau(data, logo);
        if (r.ok === false) throw { code: "P0001", message: `Réseau enregistré, mais le logo a été refusé. ${r.erreur}` };
      }
    },
    onSuccess: () => { rafraichir(); setEdition(null); setFichier(null); toast.success("Réseau enregistré"); },
    onError: (e: { code?: string; message?: string }) => { rafraichir(); toast.error(messageAdmin(e, "Enregistrement impossible. Réessaie.")); },
  });

  const retirerLogo = useMutation({
    mutationFn: async (id: string) => {
      const r = await envoyerLogoReseau(id, null);
      if (r.ok === false) throw { code: "P0001", message: r.erreur };
    },
    onSuccess: () => { rafraichir(); setEdition((e) => (e ? { ...e, logo: null } : e)); toast.success("Logo retiré"); },
    onError: (e: { code?: string; message?: string }) => toast.error(messageAdmin(e, "Le logo n'a pas pu être retiré.")),
  });

  const ouvrir = (r: ReseauAdmin | null, change: Partial<Form> = {}, titre?: string) => {
    setFichier(null);
    setEdition({ id: r?.id ?? null, form: { ...(r ? versForm(r) : VIDE), ...change }, titre: titre ?? (r ? `Modifier ${r.nom}` : "Ajouter un réseau"), logo: r?.logo ?? null });
  };
  const decider = (r: ReseauAdmin, statut: StatutReseau) => enregistrer.mutate({ id: r.id, form: { ...versForm(r), role: "signale", statut } });

  const copier = async (lien: string) => {
    try { await navigator.clipboard.writeText(lien); toast.success("Lien copié"); }
    catch { toast.error("Copie impossible : sélectionne le lien et copie-le à la main."); }
  };
  const telechargerQr = async (r: ReseauAdmin) => {
    try {
      const url = await QRCode.toDataURL(lienDiffusion(r.slug), { width: 1024, margin: 2, errorCorrectionLevel: "M", color: { dark: "#0F0F12", light: "#FFFFFF" } });
      const a = document.createElement("a");
      a.href = url; a.download = `qr-recensement-${r.slug}.png`; a.click();
    } catch { toast.error("Le QR code n'a pas pu être créé."); }
  };

  const f = edition?.form;
  const maj = <K extends keyof Form>(k: K, v: Form[K]) => setEdition((e) => (e ? { ...e, form: { ...e.form, [k]: v } } : e));
  const basculerRegion = (v: string) => f && maj("regions", f.regions.includes(v) ? f.regions.filter((x) => x !== v) : [...f.regions, v]);
  const changerRole = (role: RoleReseau) => setEdition((e) => (e ? { ...e, form: { ...e.form, role, statut: role === "signale" ? (e.form.statut === "partenaire" ? "signale" : e.form.statut) : "partenaire" } } : e));
  const manque = !f ? "" : !f.nom.trim() ? "Indique le nom du réseau." : f.portee === "regionale" && f.regions.length === 0 ? "Coche au moins une région."
    : f.role === "partenaire" && !f.charte ? "Indique la date d'acceptation de la charte." : "";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <p className="text-sm text-muted-foreground max-w-[70ch]">Un réseau proposé par le public reste « En attente » tant qu'il n'est pas validé. Les contacts ne sont jamais affichés sur le site.</p>
        <button type="button" className={btnPrimary} onClick={() => ouvrir(null)}><Plus className="w-4 h-4" aria-hidden /> Ajouter un réseau</button>
      </div>

      {isLoading && <Loader2 className="w-6 h-6 animate-spin motion-reduce:animate-none text-primary" aria-label="Chargement" />}
      {isError && <p role="alert">Les réseaux n'ont pas pu être chargés. Recharge la page.</p>}

      <ul className="border-t-2 border-encre divide-y divide-filet">
        {reseaux.map((r) => {
          const logo = logoSur(r.logo);
          const lien = lienDiffusion(r.slug);
          return (
            <li key={r.id} className={`py-5 grid gap-4 md:grid-cols-[72px_1fr] ${r.statut === "refuse" ? "opacity-60" : ""}`}>
              <div className="w-[72px] h-[72px] border-2 border-encre bg-surface flex items-center justify-center p-1.5">
                {logo ? <img src={logo} alt={`Logo de ${r.nom}`} className="max-w-full max-h-full object-contain" /> : <span className="font-mono text-[10px] uppercase text-muted-foreground text-center leading-tight">Pas de logo</span>}
              </div>
              <div className="min-w-0 space-y-2">
                <p className="font-bold text-lg leading-tight flex flex-wrap items-center gap-2">
                  {r.nom}
                  <span className={`${pastille} ${r.role !== "signale" ? "bg-encre text-surface" : ""}`}>{ROLES_RESEAU[r.role]}</span>
                  <span className={`${pastille} ${r.statut === "en_attente" ? "bg-accent text-accent-foreground border-accent" : ""}`}>{STATUTS_RESEAU[r.statut]}</span>
                </p>
                <p className="text-sm">
                  {couvertureReseau(r) || "Aucune région"}{r.ville ? ` · ${r.ville}` : ""}
                  {r.lien && <> · <a href={r.lien} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 underline underline-offset-4 break-all">{r.lien} <ExternalLink className="w-3 h-3 shrink-0" aria-hidden /></a></>}
                </p>
                {(r.contact_nom || r.contact_email) && (
                  <p className="text-sm text-muted-foreground break-all">
                    Contact (jamais publié) : {r.contact_nom} {r.contact_email && <a href={`mailto:${r.contact_email}`} className="underline underline-offset-4">{r.contact_email}</a>}{r.contact_telephone ? ` · ${r.contact_telephone}` : ""}
                  </p>
                )}
                {r.relation !== "admin" && <p className="text-sm text-muted-foreground">Proposé par le public : {r.relation === "anime" ? "« Je l'anime »" : "« Je le connais »"}</p>}
                {r.role === "partenaire" && r.charte_acceptee_le && <p className="text-sm text-muted-foreground">Charte acceptée le {new Date(r.charte_acceptee_le).toLocaleDateString("fr-FR")}</p>}

                {aLienDiffusion(r) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor={`lien-${r.id}`} className="sr-only">Lien de diffusion de {r.nom}</label>
                    <input id={`lien-${r.id}`} readOnly value={lien} onFocus={(e) => e.currentTarget.select()} className="h-9 flex-1 min-w-[240px] max-w-[520px] border border-encre bg-surface px-2 font-mono text-xs" />
                    <button type="button" className={btnPetit} onClick={() => copier(lien)} aria-label={`Copier le lien de diffusion de ${r.nom}`}><Copy className="w-4 h-4" aria-hidden /> Copier</button>
                    <button type="button" className={btnPetit} onClick={() => telechargerQr(r)} aria-label={`Télécharger le QR code de ${r.nom}`}><QrCode className="w-4 h-4" aria-hidden /> QR code</button>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {(r.statut === "en_attente" || r.statut === "refuse") && <button type="button" className={btnPetit} disabled={enregistrer.isPending} onClick={() => decider(r, "signale")} aria-label={`Valider ${r.nom}`}>Valider</button>}
                  {(r.statut === "en_attente" || r.statut === "signale") && (
                    <button type="button" className={btnPetit} onClick={() => ouvrir(r, { role: "partenaire", statut: "partenaire" }, `Passer ${r.nom} en partenaire`)} aria-label={`Passer ${r.nom} en partenaire`}>Passer en partenaire</button>
                  )}
                  {(r.statut === "en_attente" || r.statut === "signale") && <button type="button" className={btnPetit} disabled={enregistrer.isPending} onClick={() => decider(r, "refuse")} aria-label={`Refuser ${r.nom}`}>Refuser</button>}
                  <button type="button" className={btnPetit} onClick={() => ouvrir(r)} aria-label={`Modifier ${r.nom}`}>Modifier</button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog open={!!edition} onOpenChange={(o) => { if (!o) { setEdition(null); setFichier(null); } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{edition?.titre}</DialogTitle>
            <DialogDescription>Le nom, les régions, la ville, le lien et le logo sont affichés sur la page du recensement. Le contact ne l'est jamais.</DialogDescription>
          </DialogHeader>
          {f && edition && (
            <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (!manque) enregistrer.mutate({ id: edition.id, form: f, logo: fichier }); }}>
              <div>
                <Label htmlFor="rs-nom">Nom du réseau *</Label>
                <Input id="rs-nom" value={f.nom} onChange={(e) => maj("nom", e.target.value)} maxLength={160} required />
              </div>
              <div>
                <Label htmlFor="rs-portee">Portée</Label>
                <select id="rs-portee" className={champ} value={f.portee} onChange={(e) => maj("portee", e.target.value as Form["portee"])} aria-describedby="rs-portee-aide">
                  <option value="regionale">Régionale (une ou plusieurs régions)</option>
                  <option value="nationale">Nationale (France entière)</option>
                </select>
                <p id="rs-portee-aide" className="mt-1 text-sm text-muted-foreground">Un réseau national est affiché à part et n'oriente jamais une fiche « Être visible ».</p>
              </div>
              <fieldset hidden={f.portee === "nationale"}>
                <legend className="text-sm font-medium mb-2">Région(s) couverte(s) *</legend>
                <div className="space-y-3 border border-input p-3 max-h-64 overflow-y-auto">
                  {GROUPES_REGIONS.map((g) => {
                    const codes = REGIONS.filter((r) => r.groupe === g.groupe);
                    const tout = codes.every((r) => f.regions.includes(r.v));
                    return (
                      <div key={g.groupe}>
                        <p className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
                          {g.l}
                          {g.groupe === "outremer" && (
                            <button type="button" className="underline underline-offset-4 normal-case tracking-normal" onClick={() => maj("regions", tout ? f.regions.filter((x) => !codes.some((r) => r.v === x)) : [...new Set([...f.regions, ...codes.map((r) => r.v)])])}>
                              {tout ? "Tout décocher" : "Tout cocher"}
                            </button>
                          )}
                        </p>
                        <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1">
                          {codes.map((r) => (
                            <label key={r.v} className="flex items-center gap-2 text-sm">
                              <input type="checkbox" className="w-4 h-4 accent-[hsl(var(--primary))]" checked={f.regions.includes(r.v)} onChange={() => basculerRegion(r.v)} />
                              {r.l}
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </fieldset>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="rs-ville">Ville</Label>
                  <Input id="rs-ville" value={f.ville} onChange={(e) => maj("ville", e.target.value)} maxLength={120} />
                </div>
                <div>
                  <Label htmlFor="rs-lien">Lien (site, Instagram ou LinkedIn)</Label>
                  <Input id="rs-lien" type="url" inputMode="url" value={f.lien} onChange={(e) => maj("lien", e.target.value)} maxLength={500} placeholder="https://" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="rs-role">Rôle</Label>
                  <select id="rs-role" className={champ} value={f.role} onChange={(e) => changerRole(e.target.value as RoleReseau)}>
                    <option value="signale">Réseau signalé</option>
                    <option value="partenaire">Partenaire du recensement</option>
                    <option value="co_porteur">Co-porteur du recensement</option>
                  </select>
                </div>
                {f.role === "signale" ? (
                  <div>
                    <Label htmlFor="rs-statut">Statut</Label>
                    <select id="rs-statut" className={champ} value={f.statut} onChange={(e) => maj("statut", e.target.value as StatutReseau)}>
                      <option value="en_attente">En attente de validation</option>
                      <option value="signale">Affiché sur la page</option>
                      <option value="refuse">Refusé</option>
                    </select>
                  </div>
                ) : f.role === "partenaire" ? (
                  <div>
                    <Label htmlFor="rs-charte">Date d'acceptation de la charte *</Label>
                    <Input id="rs-charte" type="date" value={f.charte} max={new Date().toISOString().slice(0, 10)} onChange={(e) => maj("charte", e.target.value)} required />
                  </div>
                ) : <p className="text-sm text-muted-foreground self-end">Affiché en tête de la liste, avec la mention « Co-porteur du recensement ».</p>}
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Logo (facultatif)</legend>
                <div className="flex flex-wrap items-center gap-3">
                  {logoSur(edition.logo) && !fichier && <img src={logoSur(edition.logo)!} alt="Logo actuel" className="h-14 w-auto max-w-[160px] object-contain border-2 border-encre bg-surface p-1" />}
                  <input ref={champFichier} type="file" accept={TYPES_LOGO_RESEAU} className="hidden" aria-hidden tabIndex={-1} onChange={(e) => setFichier(e.target.files?.[0] ?? null)} />
                  <button type="button" className={btnPetit} onClick={() => champFichier.current?.click()}><Upload className="w-4 h-4" aria-hidden /> {edition.logo || fichier ? "Remplacer le logo" : "Choisir un logo"}</button>
                  {fichier && (
                    <span className="text-sm inline-flex items-center gap-1 break-all">
                      {fichier.name}
                      <button type="button" onClick={() => { setFichier(null); if (champFichier.current) champFichier.current.value = ""; }} aria-label="Ne pas envoyer ce fichier" className="p-1"><X className="w-4 h-4" aria-hidden /></button>
                    </span>
                  )}
                  {edition.id && edition.logo && !fichier && <button type="button" className={btnPetit} disabled={retirerLogo.isPending} onClick={() => retirerLogo.mutate(edition.id!)}>Retirer le logo</button>}
                </div>
                <p className="text-sm text-muted-foreground">PNG, JPG ou SVG, 2 Mo au maximum. Le fichier est contrôlé à l'envoi ; un SVG est nettoyé. À déposer seulement avec l'accord du réseau.</p>
              </fieldset>

              <fieldset className="space-y-3">
                <legend className="text-sm font-medium">Contact (facultatif, jamais publié)</legend>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div><Label htmlFor="rs-cnom">Nom</Label><Input id="rs-cnom" value={f.contact_nom} onChange={(e) => maj("contact_nom", e.target.value)} maxLength={120} /></div>
                  <div><Label htmlFor="rs-cemail">E-mail</Label><Input id="rs-cemail" type="email" value={f.contact_email} onChange={(e) => maj("contact_email", e.target.value)} maxLength={255} /></div>
                  <div><Label htmlFor="rs-ctel">Téléphone</Label><Input id="rs-ctel" type="tel" value={f.contact_telephone} onChange={(e) => maj("contact_telephone", e.target.value)} maxLength={30} /></div>
                </div>
              </fieldset>

              {manque && <p className="text-sm font-bold text-destructive" role="status">{manque}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" className={btnSecondary} onClick={() => { setEdition(null); setFichier(null); }}>Annuler</button>
                <button type="submit" className={btnPrimary} disabled={enregistrer.isPending || !!manque}>
                  {enregistrer.isPending && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden />}
                  Enregistrer
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Reseaux;
