-- Recensement : la base accordait par défaut tous les droits aux nouveaux tableaux. On ne garde que le strict nécessaire
-- (la RLS bloquait déjà toute ligne ; ici, même la requête est refusée).
REVOKE ALL ON public.recensement_reponses, public.recensement_visibles, public.recensement_emails_resultats,
  public.recensement_reseaux, public.recensement_empreintes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.recensement_reponses, public.recensement_visibles, public.recensement_emails_resultats,
  public.recensement_reseaux TO authenticated;
REVOKE ALL ON SEQUENCE public.recensement_empreintes_id_seq FROM PUBLIC, anon, authenticated;