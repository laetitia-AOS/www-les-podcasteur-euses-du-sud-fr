import { EMAIL_CONTACT } from "@/lib/recensement";

/** Mention sur les données, en bas de chaque page du recensement. */
const MentionDonnees = () => (
  <aside aria-label="Tes données" className="mt-14 pt-6 border-t border-filet text-sm text-muted-foreground space-y-2 max-w-[70ch]">
    <p>
      Réponses anonymes, conservées par les Podcasteur·euses du Sud pendant 3 ans. Les résultats sont publiés uniquement sous forme agrégée, et aucun chiffre n'est diffusé s'il repose sur moins de 5 réponses. Chaque réseau partenaire reçoit les résultats de son territoire et peut les utiliser librement.
    </p>
    <p>
      Pour faire supprimer tes coordonnées (formulaires « Être visible », « Recevoir les résultats » ou réseau) :{" "}
      <a href={`mailto:${EMAIL_CONTACT}`} className="font-bold text-foreground underline underline-offset-4">{EMAIL_CONTACT}</a>
    </p>
  </aside>
);

export default MentionDonnees;
