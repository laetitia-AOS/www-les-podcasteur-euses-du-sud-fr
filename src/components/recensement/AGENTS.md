# Recensement « On se compte »

- **Recensement « On se compte » :** questions, choix et nettoyage dans `supabase/functions/_shared/recensement.ts` (lu par le site via `src/lib/recensement.ts`), repris à l'identique par les contraintes de la base (vérifié par `src/lib/recensement.test.ts`), pour qu'une liste ne diverge jamais. Tables `recensement_*` jamais reliées entre elles, sans accès direct : écriture par la fonction `recensement` seulement, lecture publique par `recensement_compteurs`, `recensement_visibles_publics`, `recensement_reseaux_publics`. Aucune colonne d'identité dans `recensement_reponses`. Règles vérifiées par `supabase/tests/recensement.sql`.
- Les textes de l'introduction, de l'écran de fin, du message à copier, de l'accord « Être visible » et de la mention données sont fournis mot pour mot par l'association : ne pas les réécrire sans demande.
- `/recensement` redirige vers le questionnaire tant que la page de présentation (lot 2) n'existe pas.
