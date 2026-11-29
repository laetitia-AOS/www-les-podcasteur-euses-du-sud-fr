// Aperçu de l'e-mail d'un numéro (brouillon ou publié), pour les admins et les éditeur·ices :
// construit par le serveur (« onde-envoi », qui relit le rôle), sans rien envoyer, même quand l'envoi n'est pas encore configuré.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { appelEnvoiOnde, type ApercuEmail } from "@/lib/onde";

const onglet = (actif: boolean) =>
  `h-10 px-3 border-2 border-encre text-sm font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${actif ? "bg-encre text-surface" : "bg-background hover:bg-muted"}`;

const ApercuEmailOnde = ({ numeroId, ouvert, onOuvert, brouillon = false }: { numeroId: string; ouvert: boolean; onOuvert: (o: boolean) => void; brouillon?: boolean }) => {
  const [version, setVersion] = useState<"abonne" | "copie">("abonne");
  const [vue, setVue] = useState<"email" | "telephone" | "texte">("email");
  const contenu = useQuery({
    queryKey: ["onde-envoi-apercu", numeroId, version],
    enabled: ouvert,
    staleTime: 0,
    gcTime: 0,
    queryFn: () => appelEnvoiOnde<ApercuEmail>("apercu", numeroId, { version }),
  });
  return (
    <Dialog open={ouvert} onOpenChange={onOuvert}>
      <DialogContent className="rounded-none max-w-[720px] w-[calc(100vw-1.5rem)] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Aperçu de l'e-mail</DialogTitle>
          <DialogDescription>
            {brouillon
              ? "Ce que recevraient les destinataires, construit à partir du brouillon enregistré. Rien n'est envoyé."
              : "Ce que recevront les destinataires, construit à partir de la version en ligne du numéro."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Version">
          <button type="button" aria-pressed={version === "abonne"} className={onglet(version === "abonne")} onClick={() => setVersion("abonne")}>Destinataires</button>
          <button type="button" aria-pressed={version === "copie"} className={onglet(version === "copie")} onClick={() => setVersion("copie")}>Copie à transférer</button>
          <span className="w-px bg-filet mx-1" aria-hidden />
          <button type="button" aria-pressed={vue === "email"} className={onglet(vue === "email")} onClick={() => setVue("email")}>Ordinateur</button>
          <button type="button" aria-pressed={vue === "telephone"} className={onglet(vue === "telephone")} onClick={() => setVue("telephone")}>Téléphone</button>
          <button type="button" aria-pressed={vue === "texte"} className={onglet(vue === "texte")} onClick={() => setVue("texte")}>Version texte</button>
        </div>
        {contenu.isLoading ? (
          <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none text-primary" aria-label="Chargement" />
        ) : contenu.isError || !contenu.data ? (
          <p role="alert" className="font-bold text-destructive">{(contenu.error as Error)?.message || "L'aperçu n'a pas pu être construit."}</p>
        ) : (
          <div className="space-y-3">
            <dl className="text-sm grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
              <dt className="font-bold">De</dt><dd className="break-words">{contenu.data.expediteur}</dd>
              <dt className="font-bold">Réponses à</dt><dd className="break-words">{contenu.data.reponse}</dd>
              <dt className="font-bold">Objet</dt><dd className="break-words">{contenu.data.objet}</dd>
            </dl>
            {vue === "texte" ? (
              <pre className="whitespace-pre-wrap break-words font-mono text-[13px] border-2 border-encre bg-background p-3 max-h-[65vh] overflow-y-auto">{contenu.data.texte}</pre>
            ) : (
              <iframe
                title="Aperçu de l'e-mail"
                sandbox=""
                srcDoc={contenu.data.html}
                className={`h-[65vh] border-2 border-encre bg-background mx-auto block ${vue === "telephone" ? "w-[364px] max-w-full" : "w-full"}`}
              />
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ApercuEmailOnde;
