import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { btnPrimary } from "@/lib/pds";
import { CLE_ETAT, CLE_RESEAUX, useEtatRecensement, useReseauxAdmin, type EtatRecensement } from "@/lib/recensementAdmin";
import { messageAdmin } from "./commun";

const MAX_MESSAGE = 500;

const Formulaire = ({ etat, lienInitial }: { etat: EtatRecensement; lienInitial: string }) => {
  const qc = useQueryClient();
  const [ouvert, setOuvert] = useState(etat.ouvert);
  const [message, setMessage] = useState(etat.message);
  const [lien, setLien] = useState(lienInitial);

  const enregistrer = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("recensement_admin_reglages", { _ouvert: ouvert, _message: message, _lien_outremer: lien.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CLE_ETAT });
      qc.invalidateQueries({ queryKey: CLE_RESEAUX });
      qc.invalidateQueries({ queryKey: ["recensement", "reseaux"] });
      toast.success(ouvert ? "Réglages enregistrés : le questionnaire est ouvert" : "Réglages enregistrés : le questionnaire est fermé");
    },
    onError: (e: { code?: string; message?: string }) => toast.error(messageAdmin(e, "Les réglages n'ont pas pu être enregistrés.")),
  });

  return (
    <form className="max-w-2xl space-y-8" onSubmit={(e) => { e.preventDefault(); enregistrer.mutate(); }}>
      <fieldset className="border-2 border-encre bg-surface p-5 space-y-4">
        <legend className="font-display font-black text-xl px-2">Questionnaire</legend>
        <div className="flex items-center gap-3">
          <Switch id="rg-ouvert" checked={ouvert} onCheckedChange={setOuvert} />
          <Label htmlFor="rg-ouvert" className="text-base font-bold">{ouvert ? "Ouvert : les réponses sont enregistrées" : "Fermé : plus aucune réponse n'est enregistrée"}</Label>
        </div>
        <div>
          <Label htmlFor="rg-message">Message affiché quand le questionnaire est fermé</Label>
          <Textarea id="rg-message" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={MAX_MESSAGE} className="mt-1.5" required />
          <p className={`font-mono text-xs mt-1 ${message.length > MAX_MESSAGE ? "text-destructive font-bold" : "text-muted-foreground"}`}>{message.length} / {MAX_MESSAGE}</p>
        </div>
      </fieldset>

      <fieldset className="border-2 border-encre bg-surface p-5 space-y-2">
        <legend className="font-display font-black text-xl px-2">Les Podcasts des Outre-mer</legend>
        <Label htmlFor="rg-lien">Lien vers Les Podcasts des Outre-mer</Label>
        <Input id="rg-lien" type="url" inputMode="url" value={lien} onChange={(e) => setLien(e.target.value)} placeholder="https://" maxLength={500} />
        <p className="text-sm text-muted-foreground">Proposé aux personnes d'Outre-mer après « Être visible », et affiché dans la liste des réseaux.</p>
      </fieldset>

      <button type="submit" className={btnPrimary} disabled={enregistrer.isPending || !message.trim()}>
        {enregistrer.isPending && <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden />}
        Enregistrer les réglages
      </button>
    </form>
  );
};

/** Réglages : ouverture du questionnaire et lien du co-porteur d'Outre-mer. La base refuse toute modification qui ne vient pas d'un·e admin. */
const Reglages = () => {
  const { data: etat, isLoading: c1, isError: e1 } = useEtatRecensement();
  const { data: reseaux, isLoading: c2, isError: e2 } = useReseauxAdmin();
  if (c1 || c2) return <Loader2 className="w-6 h-6 animate-spin motion-reduce:animate-none text-primary" aria-label="Chargement" />;
  if (e1 || e2 || !etat || !reseaux) return <p role="alert">Les réglages n'ont pas pu être chargés. Recharge la page.</p>;
  return <Formulaire etat={etat} lienInitial={reseaux.find((r) => r.slug === "outremer")?.lien || ""} />;
};

export default Reglages;
