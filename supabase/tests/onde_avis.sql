-- Avis anonymes de L'Onde : tout est annulé par l'exception finale ; notice attendue ONDE_AVIS_OK.
-- Exécuter avec l'outil de base de données privilégié.
DO $$
DECLARE
  publie uuid := gen_random_uuid(); brouillon uuid := gen_random_uuid();
  r jsonb; ok boolean; i int;
BEGIN
  INSERT INTO public.onde_numeros (id, numero, mois, slug, titre, chapeau, couverture_url, couverture_alt, statut)
  VALUES (publie, 9981, '2030-01-01', 'essai-avis', 'Essai fictif', 'Chapeau fictif',
    'https://abcd.supabase.co/functions/v1/onde-media/' || publie || '/couverture.jpg', 'Image fictive', 'publie');
  INSERT INTO public.onde_numeros (id, numero, mois, slug, statut) VALUES (brouillon, 9982, '2030-02-01', 'essai-avis-brouillon', 'brouillon');

  -- Visiteur·ice : vote accepté sur un numéro publié, refusé sur un brouillon, un numéro inconnu ou une valeur invalide
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  SET LOCAL ROLE anon;
  r := public.onde_avis_voter(publie, 'oui');
  IF r->>'statut' <> 'ok' OR r->>'slug' IS NULL THEN RAISE EXCEPTION 'ECHEC : vote valide refusé : %', r; END IF;
  r := public.onde_avis_voter(publie, 'bof');
  IF r->>'statut' <> 'ok' THEN RAISE EXCEPTION 'ECHEC : vote « bof » refusé : %', r; END IF;
  FOR r IN SELECT x FROM (VALUES
    (public.onde_avis_voter(brouillon, 'oui')), (public.onde_avis_voter(gen_random_uuid(), 'oui')),
    (public.onde_avis_voter(publie, 'non')), (public.onde_avis_voter(publie, 'OUI')), (public.onde_avis_voter(publie, NULL)), (public.onde_avis_voter(NULL, 'oui'))) v(x)
  LOOP
    IF r->>'statut' <> 'refuse' OR r ? 'slug' THEN RAISE EXCEPTION 'ECHEC : vote invalide accepté : %', r; END IF;
  END LOOP;

  -- Ni lecture ni écriture directe, ni bilan
  ok := false; BEGIN PERFORM 1 FROM public.onde_avis; EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : lecture directe possible sans connexion'; END IF;
  ok := false; BEGIN INSERT INTO public.onde_avis (numero_id, valeur) VALUES (publie, 'oui'); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : écriture directe possible sans connexion'; END IF;
  ok := false; BEGIN PERFORM public.onde_avis_bilan(publie); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : bilan lisible sans connexion'; END IF;
  RESET ROLE;

  -- Membre connecté·e sans rôle : rien non plus
  PERFORM set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid()::text, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  ok := false; BEGIN PERFORM 1 FROM public.onde_avis; EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : lecture directe possible pour un·e membre'; END IF;
  ok := false; BEGIN INSERT INTO public.onde_avis (numero_id, valeur) VALUES (publie, 'oui'); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : écriture directe possible pour un·e membre'; END IF;
  ok := false; BEGIN PERFORM public.onde_avis_bilan(publie); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : bilan lisible sans rôle'; END IF;
  RESET ROLE;

  -- Les deux avis valides sont enregistrés, et rien d'autre (le bilan réservé à l'équipe lit ces lignes)
  IF (SELECT count(*) FILTER (WHERE valeur = 'oui') || '/' || count(*) FILTER (WHERE valeur = 'bof') FROM public.onde_avis WHERE numero_id = publie) <> '1/1'
     OR EXISTS (SELECT 1 FROM public.onde_avis WHERE numero_id = brouillon) THEN RAISE EXCEPTION 'ECHEC : avis enregistrés'; END IF;
  IF has_function_privilege('anon', 'public.onde_avis_bilan(uuid)', 'EXECUTE') THEN RAISE EXCEPTION 'ECHEC : bilan ouvert sans connexion'; END IF;

  -- Rien sur la personne : seulement le numéro, la réponse et la date
  IF (SELECT array_agg(column_name::text ORDER BY column_name) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'onde_avis')
     <> ARRAY['cree_le', 'id', 'numero_id', 'valeur'] THEN RAISE EXCEPTION 'ECHEC : colonnes inattendues'; END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.onde_avis'::regclass) OR EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'onde_avis') THEN
    RAISE EXCEPTION 'ECHEC : règles d''accès';
  END IF;

  -- Plafond : 60 avis par minute, le suivant n'est pas enregistré
  i := (SELECT count(*) FROM public.onde_avis WHERE cree_le > now() - interval '1 minute');
  INSERT INTO public.onde_avis (numero_id, valeur) SELECT publie, 'oui' FROM generate_series(1, 60 - i);
  r := public.onde_avis_voter(publie, 'oui');
  IF r->>'statut' <> 'trop' THEN RAISE EXCEPTION 'ECHEC : plafond non appliqué : %', r; END IF;
  IF (SELECT count(*) FROM public.onde_avis WHERE numero_id = publie) <> 60 - i + 2 THEN RAISE EXCEPTION 'ECHEC : avis enregistré au-delà du plafond'; END IF;

  RAISE EXCEPTION 'ONDE_AVIS_OK';
EXCEPTION WHEN OTHERS THEN
  RESET ROLE;
  IF SQLERRM = 'ONDE_AVIS_OK' THEN RAISE NOTICE 'ONDE_AVIS_OK'; ELSE RAISE; END IF;
END $$;
