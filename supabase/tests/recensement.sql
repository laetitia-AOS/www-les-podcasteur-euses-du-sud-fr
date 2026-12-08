-- Recensement « On se compte » : règles d'accès et fonctions serveur. Données fictives uniquement.
-- Tout est annulé par l'exception finale ; notice attendue RECENSEMENT_OK. Exécuter avec l'outil de base de données privilégié.
DO $$
DECLARE
  r jsonb; ok boolean; n int; t text; avant int; e text := repeat('ab', 32);
  rep jsonb := '{"roles":["auteur","autre"],"anciennete":"1_3_ans","region":"bretagne","departement":"35","aide_publique":"jamais","aide_aupres":["drac"],"besoins":["financement","tarifs"],"reseau_membre":"oui","reseau_nom":"  <b>Collectif</b> fictif ","commentaire":"Essai <script>fictif</script>"}';
  vis jsonb := '{"nom":"Camille Essai","nom_podcast":"Podcast fictif","lien_ecoute":"https://exemple.test/podcast","email":"Camille@Exemple.test","telephone":"06 00 00 00 00","consentement":true}';
BEGIN
  avant := (SELECT count(*) FROM public.recensement_reponses);
  INSERT INTO public.recensement_reseaux (nom, slug, regions, lien, contact_email, relation, role, statut)
  VALUES ('Réseau fictif', 'test-fictif', ARRAY['bretagne'], 'https://exemple.test', 'contact@exemple.test', 'anime', 'partenaire', 'partenaire'),
         ('Réseau refusé', 'test-refuse', '{}', NULL, NULL, 'connait', 'signale', 'refuse'),
         ('Réseau en attente', 'test-attente', '{}', NULL, 'attente@exemple.test', 'anime', 'signale', 'en_attente');

  -- Réponse : réseau relais connu gardé, inconnu ou refusé → « direct » ; textes nettoyés ; date au jour
  PERFORM public.recensement_repondre(rep, 'test-fictif');
  PERFORM public.recensement_repondre(rep, 'inconnu');
  PERFORM public.recensement_repondre(rep, 'test-refuse');
  PERFORM public.recensement_repondre(rep, NULL);
  IF (SELECT count(*) FROM public.recensement_reponses WHERE reseau_relais = 'test-fictif') <> 1 THEN RAISE EXCEPTION 'ECHEC : réseau relais non gardé'; END IF;
  IF (SELECT count(*) FROM public.recensement_reponses) - avant <> 4 OR (SELECT count(*) FROM public.recensement_reponses WHERE reseau_relais IN ('inconnu','test-refuse')) <> 0 THEN RAISE EXCEPTION 'ECHEC : réseau inconnu non ramené à direct'; END IF;
  SELECT reseau_nom || '|' || commentaire || '|' || cardinality(aide_aupres) || '|' || pg_typeof(created_at) INTO t FROM public.recensement_reponses WHERE reseau_relais = 'test-fictif';
  IF t <> 'b Collectif /b fictif|Essai script fictif /script|0|date' THEN RAISE EXCEPTION 'ECHEC : nettoyage : %', t; END IF;

  -- Valeurs hors liste, question obligatoire vide, 4 besoins, département d'une autre région : refusés par la base
  FOREACH t IN ARRAY ARRAY['{"age":"99"}', '{"roles":[]}', '{"roles":["pirate"]}', '{"region":"atlantide"}', '{"region":null}',
    '{"besoins":["financement","formation","studio","tarifs"]}', '{"departement":"13"}', '{"region":"monaco","departement":"06"}'] LOOP
    ok := false;
    BEGIN PERFORM public.recensement_repondre(rep || t::jsonb, ''); EXCEPTION WHEN check_violation OR not_null_violation THEN ok := true; END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : réponse invalide acceptée : %', t; END IF;
  END LOOP;

  -- Être visible : orientation selon la région, accord obligatoire, lien http(s) et e-mail valides
  r := public.recensement_rendre_visible(vis || '{"region":"corse"}');
  IF r->>'orientation' <> 'pds' THEN RAISE EXCEPTION 'ECHEC : Corse : %', r; END IF;
  r := public.recensement_rendre_visible(vis || '{"region":"monaco"}');
  IF r->>'orientation' <> 'pds' THEN RAISE EXCEPTION 'ECHEC : Monaco : %', r; END IF;
  r := public.recensement_rendre_visible(vis || '{"region":"guadeloupe"}');
  IF r->>'orientation' <> 'outremer' THEN RAISE EXCEPTION 'ECHEC : Outre-mer : %', r; END IF;
  r := public.recensement_rendre_visible(vis || '{"region":"bretagne"}');
  IF r->>'orientation' <> 'reseau' OR r->>'reseau_nom' <> 'Réseau fictif' OR r ? 'contact_email' THEN RAISE EXCEPTION 'ECHEC : réseau partenaire : %', r; END IF;
  -- Un réseau national, même partenaire, n'oriente jamais : hors Sud, Outre-mer et région d'un partenaire, c'est « aucun ».
  INSERT INTO public.recensement_reseaux (nom, slug, portee, regions, lien, relation, role, statut)
  VALUES ('Réseau national fictif', 'test-national', 'nationale', '{}', 'https://exemple.test/national', 'admin', 'partenaire', 'partenaire');
  ok := false; BEGIN UPDATE public.recensement_reseaux SET regions = ARRAY['normandie'] WHERE slug = 'test-national'; EXCEPTION WHEN check_violation THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : un réseau national a reçu des régions'; END IF;
  r := public.recensement_rendre_visible(vis || '{"region":"normandie"}');
  IF r->>'orientation' <> 'aucun' THEN RAISE EXCEPTION 'ECHEC : sans réseau : %', r; END IF;
  IF (SELECT count(*) FROM public.recensement_visibles WHERE email = 'camille@exemple.test' AND statut = 'en_attente' AND (region <> 'bretagne' OR reseau_oriente = 'test-fictif')) <> 5 THEN RAISE EXCEPTION 'ECHEC : fiches visibles mal enregistrées'; END IF;
  FOREACH t IN ARRAY ARRAY['{"region":"corse","consentement":false}', '{"region":"corse","lien_ecoute":"javascript:alert(1)"}', '{"region":"corse","email":"pas-une-adresse"}',
    '{"region":"ailleurs"}', '{"region":"corse","nom":"  "}', '{"region":"corse","telephone":"<script>"}'] LOOP
    ok := false;
    BEGIN PERFORM public.recensement_rendre_visible(vis || t::jsonb); EXCEPTION WHEN raise_exception OR check_violation OR not_null_violation THEN ok := true; END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : fiche invalide acceptée : %', t; END IF;
  END LOOP;

  -- Résultats : une adresse n'est gardée qu'une fois, accord obligatoire
  PERFORM public.recensement_inscrire_resultats(' Camille@Exemple.test ', true);
  PERFORM public.recensement_inscrire_resultats('camille@exemple.test', true);
  IF (SELECT count(*) FROM public.recensement_emails_resultats WHERE email = 'camille@exemple.test') <> 1 THEN RAISE EXCEPTION 'ECHEC : adresse en double'; END IF;
  ok := false; BEGIN PERFORM public.recensement_inscrire_resultats('autre@exemple.test', false); EXCEPTION WHEN raise_exception THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : résultats sans accord acceptés'; END IF;

  -- Limite : 30 envois par heure et par empreinte ; empreintes de plus de 24 h effacées
  INSERT INTO public.recensement_empreintes (empreinte, created_at) VALUES (repeat('cd', 32), now() - interval '25 hours');
  FOR n IN 1..30 LOOP IF NOT public.recensement_limite(e) THEN RAISE EXCEPTION 'ECHEC : envoi % refusé', n; END IF; END LOOP;
  IF public.recensement_limite(e) THEN RAISE EXCEPTION 'ECHEC : 31e envoi accepté'; END IF;
  IF public.recensement_limite('x') THEN RAISE EXCEPTION 'ECHEC : empreinte mal formée acceptée'; END IF;
  IF EXISTS (SELECT 1 FROM public.recensement_empreintes WHERE empreinte = repeat('cd', 32)) THEN RAISE EXCEPTION 'ECHEC : vieille empreinte gardée'; END IF;

  -- Ajoute ton réseau : toujours « en attente », contact gardé seulement pour « Je l'anime », pas de doublon, champs vérifiés
  PERFORM public.recensement_signaler_reseau('{"nom":" <b>Collectif</b> signalé fictif ","regions":["bretagne","bretagne","corse"],"ville":"Rennes","lien":"https://exemple.test/collectif","relation":"anime","contact_nom":"Camille Essai","contact_email":" Camille@Exemple.test ","contact_telephone":"06 00 00 00 00"}');
  PERFORM public.recensement_signaler_reseau('{"nom":"B COLLECTIF /B signalé fictif","regions":["bretagne"],"lien":"https://exemple.test/doublon","relation":"connait"}');
  PERFORM public.recensement_signaler_reseau('{"nom":"Réseau connu fictif","regions":["guyane"],"lien":"https://exemple.test/connu","relation":"connait","contact_nom":"Camille Essai","contact_email":"camille@exemple.test","statut":"partenaire","role":"co_porteur"}');
  PERFORM public.recensement_signaler_reseau('{"nom":"Réseau partout fictif signalé national","portee":"nationale","regions":["bretagne"],"lien":"https://exemple.test/partout","relation":"connait"}');
  IF NOT EXISTS (SELECT 1 FROM public.recensement_reseaux WHERE nom = 'Réseau partout fictif signalé national' AND portee = 'nationale' AND regions = '{}' AND statut = 'en_attente') THEN RAISE EXCEPTION 'ECHEC : réseau national signalé'; END IF;
  ok := false; BEGIN PERFORM public.recensement_signaler_reseau('{"nom":"Réseau mondial fictif test","portee":"mondiale","regions":["bretagne"],"lien":"https://exemple.test/mondial","relation":"connait"}'); EXCEPTION WHEN raise_exception THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : portée inconnue acceptée'; END IF;
  SELECT string_agg(concat_ws('|', nom, statut, role, relation, cardinality(regions), coalesce(contact_email, '-'), slug ~ '^[a-z0-9-]+-[0-9a-f]{6}$'), ' ; ' ORDER BY lower(nom)) INTO t
    FROM public.recensement_reseaux WHERE nom ILIKE '%fictif' AND slug NOT LIKE 'test-%';
  IF t <> 'b Collectif /b signalé fictif|en_attente|signale|anime|2|camille@exemple.test|t ; Réseau connu fictif|en_attente|signale|connait|1|-|t' THEN RAISE EXCEPTION 'ECHEC : réseaux signalés : %', t; END IF;
  FOREACH t IN ARRAY ARRAY['{"nom":" "}', '{"regions":[]}', '{"regions":["atlantide"]}', '{"relation":"admin"}', '{"relation":"anime"}', '{"lien":"javascript:alert(1)"}', '{"lien":null}', '{"lien":" "}', '{"lien":"instagram.com/reseau"}',
    '{"relation":"anime","contact_nom":"Camille","contact_email":"pas-une-adresse"}', '{"relation":"anime","contact_nom":"Camille","contact_email":"c@exemple.test","contact_telephone":"<script>"}'] LOOP
    ok := false;
    BEGIN PERFORM public.recensement_signaler_reseau('{"nom":"Réseau invalide fictif","regions":["corse"],"lien":"https://exemple.test/invalide","relation":"connait"}'::jsonb || t::jsonb); EXCEPTION WHEN raise_exception OR check_violation OR not_null_violation THEN ok := true; END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : réseau invalide accepté : %', t; END IF;
  END LOOP;

  UPDATE public.recensement_visibles SET statut = 'publie' WHERE email = 'camille@exemple.test' AND region = 'corse';

  -- Visiteur·ice sans compte : aucune table lisible ni modifiable, aucune fonction d'écriture ; seulement compteurs et listes publiques
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  SET LOCAL ROLE anon;
  FOREACH t IN ARRAY ARRAY['recensement_reponses', 'recensement_visibles', 'recensement_emails_resultats', 'recensement_reseaux', 'recensement_empreintes'] LOOP
    ok := false; BEGIN EXECUTE format('SELECT count(*) FROM public.%I', t) INTO n; EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : % lisible sans compte', t; END IF;
    ok := false; BEGIN EXECUTE format('DELETE FROM public.%I', t); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : % modifiable sans compte', t; END IF;
  END LOOP;
  ok := false; BEGIN INSERT INTO public.recensement_reponses (roles, region) VALUES (ARRAY['auteur'], 'corse'); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : écriture directe sans compte'; END IF;
  ok := false; BEGIN PERFORM public.recensement_repondre(rep, ''); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : recensement_repondre appelable sans compte'; END IF;
  ok := false; BEGIN PERFORM public.recensement_rendre_visible(vis || '{"region":"corse"}'); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : recensement_rendre_visible appelable sans compte'; END IF;
  ok := false; BEGIN PERFORM public.recensement_inscrire_resultats('x@exemple.test', true); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : recensement_inscrire_resultats appelable sans compte'; END IF;
  ok := false; BEGIN PERFORM public.recensement_limite(e); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : recensement_limite appelable sans compte'; END IF;
  ok := false; BEGIN PERFORM public.recensement_signaler_reseau('{"nom":"Réseau pirate fictif","regions":["corse"],"relation":"connait"}'); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : recensement_signaler_reseau appelable sans compte'; END IF;

  r := public.recensement_compteurs();
  IF (r->>'total')::int <> avant + 4 OR (r->'regions'->>'bretagne')::int < 4 OR r::text ~* 'exemple|collectif|fictif' THEN RAISE EXCEPTION 'ECHEC : compteurs : %', r; END IF;
  SELECT count(*), string_agg(to_jsonb(v)::text, '') INTO n, t FROM public.recensement_visibles_publics() v WHERE v.nom_podcast = 'Podcast fictif';
  IF n <> 1 OR t ~* 'camille|exemple\.test"?,|06 00' OR t !~ 'corse' THEN RAISE EXCEPTION 'ECHEC : fiches publiques : % %', n, t; END IF;
  SELECT count(*), string_agg(to_jsonb(x)::text, '') INTO n, t FROM public.recensement_reseaux_publics() x WHERE x.nom LIKE 'Réseau %';
  IF n <> 1 OR t ~* 'contact|@|anime' THEN RAISE EXCEPTION 'ECHEC : réseaux publics : % %', n, t; END IF;
  IF EXISTS (SELECT 1 FROM public.recensement_reseaux_publics() x WHERE x.nom ILIKE '%signalé fictif' OR x.nom = 'Réseau connu fictif') THEN RAISE EXCEPTION 'ECHEC : réseau en attente affiché'; END IF;
  RESET ROLE;

  -- Membre connecté·e sans rôle admin : aucune ligne lisible, aucune écriture, aucune fonction d'écriture
  PERFORM set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid()::text, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  FOREACH t IN ARRAY ARRAY['recensement_reponses', 'recensement_visibles', 'recensement_emails_resultats', 'recensement_reseaux'] LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', t) INTO n;
    IF n <> 0 THEN RAISE EXCEPTION 'ECHEC : % lisible par un·e membre (% lignes)', t, n; END IF;
    ok := false; BEGIN EXECUTE format('DELETE FROM public.%I', t); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : % modifiable par un·e membre', t; END IF;
  END LOOP;
  ok := false; BEGIN PERFORM 1 FROM public.recensement_empreintes; EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : empreintes lisibles par un·e membre'; END IF;
  ok := false; BEGIN INSERT INTO public.recensement_visibles (nom, nom_podcast, lien_ecoute, region, email, consentement) VALUES ('a', 'b', 'https://exemple.test', 'corse', 'a@exemple.test', true); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : écriture directe par un·e membre'; END IF;
  ok := false; BEGIN PERFORM public.recensement_repondre(rep, ''); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : recensement_repondre appelable par un·e membre'; END IF;
  ok := false; BEGIN PERFORM public.recensement_rendre_visible(vis || '{"region":"corse"}'); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : recensement_rendre_visible appelable par un·e membre'; END IF;
  ok := false; BEGIN PERFORM public.recensement_signaler_reseau('{"nom":"Réseau pirate fictif","regions":["corse"],"relation":"connait"}'); EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : recensement_signaler_reseau appelable par un·e membre'; END IF;
  IF (public.recensement_compteurs()->>'total')::int <> avant + 4 THEN RAISE EXCEPTION 'ECHEC : compteurs illisibles pour un·e membre'; END IF;
  RESET ROLE;

  RAISE EXCEPTION 'RECENSEMENT_OK';
EXCEPTION WHEN OTHERS THEN
  RESET ROLE;
  IF SQLERRM = 'RECENSEMENT_OK' THEN RAISE NOTICE 'RECENSEMENT_OK'; ELSE RAISE; END IF;
END $$;
