import { useState } from "react";
import { btnPrimary, btnSecondary } from "@/lib/pds";
import { messagePartage } from "@/lib/recensement";

/** Message à faire passer : copie, et partage du téléphone quand il existe. Le lien garde le même réseau relais. */
const Partage = ({ relais }: { relais: string | null }) => {
  const [copie, setCopie] = useState<"non" | "oui" | "echec">("non");
  const message = messagePartage(relais);
  const natif = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopie("oui");
    } catch { setCopie("echec"); }
  };
  const partager = async () => {
    try { await navigator.share({ text: message }); } catch { /* partage annulé : sans effet */ }
  };

  return (
    <div className="border-2 border-encre bg-surface p-5 sm:p-6">
      <p className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Le message à envoyer</p>
      <p className="mt-2 text-[15px] leading-relaxed break-words select-all">{message}</p>
      <div className="mt-5 flex flex-col sm:flex-row gap-3">
        <button type="button" onClick={copier} className={btnPrimary}>{copie === "oui" ? "Message copié" : "Copier le message"}</button>
        {natif && <button type="button" onClick={partager} className={btnSecondary}>Partager depuis mon téléphone</button>}
      </div>
      <p className="mt-3 text-sm min-h-[1.25rem]" role="status">
        {copie === "oui" && "Colle-le dans un message à 3 podcasteur·euses que tu connais."}
        {copie === "echec" && "La copie n'a pas marché : sélectionne le message ci-dessus et copie-le à la main."}
      </p>
    </div>
  );
};

export default Partage;
