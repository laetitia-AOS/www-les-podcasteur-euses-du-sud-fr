-- Recensement « On se compte », administration : personne d'autre qu'un·e admin n'atteint les chiffres détaillés, les contacts,
-- les exports ni les réglages ; questionnaire fermé = aucune réponse. Données fictives uniquement.
-- Tout est annulé par l'exception finale ; notice attendue RECENSEMENT_ADMIN_OK. Exécuter avec l'outil de base de données privilégié.
-- (Le parcours d'un·e admin se vérifie avec un compte de test promu le temps du contrôle, jamais avec un vrai compte.)
DO $$
DECLARE
  ok boolean; n int; t text; journal int; fiche uuid; reseau uuid;
  rep jsonb := '{"roles":["auteur"],"region":"bretagne"}';
  appels text[] := ARRAY[
    'SELECT public.recensement_admin_bilan(NULL, NULL)',
    'SELECT public.recensement_admin_export(''reponses'', NULL, NULL)',
    'SELECT public.recensement_admin_export(''visibles'', ARRAY[''bretagne''], NULL)',
    'SELECT public.recensement_admin_export(''emails'', NULL, NULL)',
    'SELECT public.recensement_admin_reglages(false, ''Fermé par un pirate fictif'', NULL, 0)',
    'SELECT public.recensement_admin_fiche(%L, ''publie'', ''aucun'', '''')',
    'SELECT public.recensement_admin_reseau(%L, ''{"nom":"Réseau pirate fictif","regions":["corse"],"role":"co_porteur"}'')',
    'SELECT public.recensement_admin_reseau(NULL, ''{"nom":"Réseau pirate fictif","regions":["corse"]}'')',
    'SELECT public.recensement_exiger_admin()'];
BEGIN
  journal := (SELECT count(*) FROM public.recensement_exports);
  INSERT INTO public.recensement_visibles (nom, nom_podcast, lien_ecoute, region, email, consentement)
  VALUES ('Camille Essai', 'Podcast fictif admin', 'https://exemple.test/podcast', 'bretagne', 'camille@exemple.test', true) RETURNING id INTO fiche;
  INSERT INTO public.recensement_reseaux (nom, slug, regions, lien, contact_email, relation, role, statut)
  VALUES ('Réseau fictif admin', 'test-fictif-admin', ARRAY['bretagne'], 'https://exemple.test', 'contact@exemple.test', 'anime', 'signale', 'en_attente') RETURNING id INTO reseau;
  INSERT INTO public.recensement_emails_resultats (email, consentement) VALUES ('resultats-admin@exemple.test', true);

  -- Visiteur·ice sans compte : aucune fonction d'administration, aucune table ; seul l'état ouvert / fermé se lit
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  SET LOCAL ROLE anon;
  FOREACH t IN ARRAY appels LOOP
    ok := false;
    BEGIN EXECUTE format(t, CASE WHEN t LIKE '%fiche%' THEN fiche ELSE reseau END); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : appel ouvert sans compte : %', t; END IF;
  END LOOP;
  FOREACH t IN ARRAY ARRAY['recensement_reglages', 'recensement_exports', 'recensement_reponses', 'recensement_visibles', 'recensement_emails_resultats', 'recensement_reseaux'] LOOP
    ok := false; BEGIN EXECUTE format('SELECT count(*) FROM public.%I', t) INTO n; EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : % lisible sans compte', t; END IF;
  END LOOP;
  IF (public.recensement_etat()->>'ouvert') IS NULL OR public.recensement_etat()::text ~* 'modifie_par|exemple' THEN RAISE EXCEPTION 'ECHEC : état public : %', public.recensement_etat(); END IF;
  RESET ROLE;

  -- Membre connecté·e sans rôle admin : mêmes refus, journal et réglages illisibles et non modifiables
  PERFORM set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid()::text, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  FOREACH t IN ARRAY appels LOOP
    ok := false;
    BEGIN EXECUTE format(t, CASE WHEN t LIKE '%fiche%' THEN fiche ELSE reseau END); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : appel ouvert à un·e membre : %', t; END IF;
  END LOOP;
  ok := false; BEGIN PERFORM 1 FROM public.recensement_reglages; EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : réglages lisibles par un·e membre'; END IF;
  ok := false; BEGIN UPDATE public.recensement_reglages SET ouvert = false; EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : réglages modifiables par un·e membre'; END IF;
  FOREACH t IN ARRAY ARRAY['recensement_exports', 'recensement_reponses', 'recensement_visibles', 'recensement_emails_resultats', 'recensement_reseaux'] LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', t) INTO n;
    IF n <> 0 THEN RAISE EXCEPTION 'ECHEC : % lisible par un·e membre (% lignes)', t, n; END IF;
  END LOOP;
  ok := false; BEGIN INSERT INTO public.recensement_exports (admin_id, type) VALUES (gen_random_uuid(), 'emails'); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : journal modifiable par un·e membre'; END IF;
  ok := false; BEGIN UPDATE public.recensement_reseaux SET statut = 'partenaire' WHERE id = reseau; EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : réseau modifiable par un·e membre'; END IF;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);

  -- Rien n'a bougé : fiche et réseau toujours en attente, aucune ligne au journal
  IF (SELECT statut FROM public.recensement_visibles WHERE id = fiche) <> 'en_attente' OR (SELECT statut || role FROM public.recensement_reseaux WHERE id = reseau) <> 'en_attentesignale'
    OR (SELECT count(*) FROM public.recensement_exports) <> journal OR NOT (SELECT ouvert FROM public.recensement_reglages) THEN
    RAISE EXCEPTION 'ECHEC : une tentative refusée a laissé une trace';
  END IF;

  -- Formulaire public : sans lien, le réseau est refusé ; avec, il reste en attente
  ok := false; BEGIN PERFORM public.recensement_signaler_reseau('{"nom":"Réseau sans lien fictif","regions":["corse"],"relation":"connait"}'); EXCEPTION WHEN raise_exception THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : réseau accepté sans lien'; END IF;
  PERFORM public.recensement_signaler_reseau('{"nom":"Réseau avec lien fictif","regions":["corse"],"lien":"https://exemple.test/reseau","relation":"connait"}');
  IF (SELECT statut || '|' || coalesce(ville, '-') FROM public.recensement_reseaux WHERE nom = 'Réseau avec lien fictif') <> 'en_attente|-' THEN RAISE EXCEPTION 'ECHEC : réseau avec lien, sans ville'; END IF;

  -- Questionnaire fermé : aucune réponse n'entre, et le message de l'équipe est renvoyé
  n := (SELECT count(*) FROM public.recensement_reponses);
  PERFORM public.recensement_repondre(rep, '');
  UPDATE public.recensement_reglages SET ouvert = false, message_ferme = 'Clos pour le test fictif.';
  ok := false; BEGIN PERFORM public.recensement_repondre(rep, ''); EXCEPTION WHEN raise_exception THEN ok := SQLERRM = 'Clos pour le test fictif.'; END;
  IF NOT ok OR (SELECT count(*) FROM public.recensement_reponses) <> n + 1 THEN RAISE EXCEPTION 'ECHEC : réponse acceptée questionnaire fermé'; END IF;
  IF public.recensement_etat() <> '{"ouvert": false, "message": "Clos pour le test fictif.", "seuil": 50}'::jsonb THEN RAISE EXCEPTION 'ECHEC : état fermé : %', public.recensement_etat(); END IF;

  RAISE EXCEPTION 'RECENSEMENT_ADMIN_OK';
EXCEPTION WHEN OTHERS THEN
  RESET ROLE;
  IF SQLERRM = 'RECENSEMENT_ADMIN_OK' THEN RAISE NOTICE 'RECENSEMENT_ADMIN_OK'; ELSE RAISE; END IF;
END $$;
