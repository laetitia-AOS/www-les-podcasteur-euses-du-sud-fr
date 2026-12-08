-- Agenda, case « Mettre en avant dans l'agenda » : réservée aux admins.
-- Tout est annulé par l'exception finale ; message attendu AGENDA_MISE_EN_AVANT_OK.
-- Exécuter avec l'outil de base de données privilégié (connexion serveur, sans compte).
DO $$
DECLARE
  evt uuid; v boolean; s text;
BEGIN
  -- Insertion par la connexion serveur (veille) : la case demandée est ignorée, l'événement reste en relecture
  INSERT INTO public.evenements (titre, date_debut, type, origine, format, propose_par_nom, statut, publie, mise_en_avant)
  VALUES ('Essai fictif mise en avant', now() + interval '30 days', 'autre', 'pds', 'en_ligne', 'Essai fictif', 'publie', true, true)
  RETURNING id, mise_en_avant, statut INTO evt, v, s;
  IF v THEN RAISE EXCEPTION 'ECHEC : mise en avant acceptée à l''insertion serveur'; END IF;
  IF s <> 'en_relecture' THEN RAISE EXCEPTION 'ECHEC : insertion serveur publiée'; END IF;

  -- Modification par la connexion serveur : la case ne bouge pas
  UPDATE public.evenements SET mise_en_avant = true, sous_titre = 'Essai' WHERE id = evt RETURNING mise_en_avant INTO v;
  IF v THEN RAISE EXCEPTION 'ECHEC : mise en avant modifiée sans admin'; END IF;

  -- Compte connecté sans rôle admin : aucune modification possible de l'événement d'un autre
  PERFORM set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid()::text, 'role', 'authenticated', 'email', 'essai-fictif@example.invalid')::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    UPDATE public.evenements SET mise_en_avant = true WHERE id = evt;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SELECT mise_en_avant INTO v FROM public.evenements WHERE id = evt;
  IF v THEN RAISE EXCEPTION 'ECHEC : mise en avant modifiée par un compte sans rôle'; END IF;

  -- Visiteur·ice : rien non plus
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  SET LOCAL ROLE anon;
  BEGIN
    UPDATE public.evenements SET mise_en_avant = true WHERE id = evt;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SELECT mise_en_avant INTO v FROM public.evenements WHERE id = evt;
  IF v THEN RAISE EXCEPTION 'ECHEC : mise en avant modifiée sans connexion'; END IF;

  RAISE EXCEPTION 'AGENDA_MISE_EN_AVANT_OK';
END $$;
