-- Vérification du bloc « Podcasts du réseau » et des nouveaux champs de L'Onde du Sud (titre et texte du bloc
-- « Événements de l'agenda », légende du bloc « Photo ou galerie »), sur un numéro fictif (n°9002).
-- Le bloc se termine par une erreur volontaire : rien n'est conservé.
-- Résultat attendu : « ONDE_GABARIT_OK ». Toute autre erreur indique une règle cassée.
DO $$
DECLARE
  editeur uuid := gen_random_uuid();
  membre uuid := gen_random_uuid();
  nid uuid;
  b jsonb;
  ok boolean;
  p1 text := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  p2 text := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  reseau jsonb;
  evts jsonb := jsonb_build_object('id', 'b-evts', 'type', 'evenements', 'rubrique', 'À l''agenda',
    'titre', 'Deux <i>villes</i>', 'texte', 'Une **intro** <script>alert(1)</script>et un [lien](javascript:alert(1)).', 'evenements', '[]'::jsonb);
  galerie jsonb := jsonb_build_object('id', 'b-img', 'type', 'images', 'rubrique', 'En images', 'images', '[]'::jsonb,
    'legende', 'Photos : <b>Camille</b> Durand');
BEGIN
  reseau := jsonb_build_object('id', 'b-reseau', 'type', 'podcasts_reseau', 'rubrique', 'Entendu sur Maritima',
    'titre', 'Le <b>réseau</b> à l''antenne', 'texte', 'Une intro <img src=x onerror=alert(1)>propre.',
    'podcasts', jsonb_build_array(
      jsonb_build_object('podcast_id', upper(p1), 'texte', 'Invitée <script>x</script>de la matinale', 'lien', 'https://exemple.invalid/replay', 'nom', 'champ inconnu'),
      jsonb_build_object('podcast_id', p2),
      jsonb_build_object('podcast_id', p1, 'texte', 'doublon')));

  -- Aucune règle d'accès élargie : seul·es les admins et éditeur·ices écrivent, personne d'autre
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'onde_numeros' AND cmd = 'INSERT' AND with_check ILIKE '%peut_editer_onde()%')
     OR NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'onde_numeros' AND cmd = 'UPDATE' AND qual ILIKE '%peut_editer_onde()%' AND with_check ILIKE '%peut_editer_onde()%')
     OR EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'onde_numeros' AND cmd IN ('INSERT', 'UPDATE', 'ALL') AND coalesce(with_check, qual) NOT ILIKE '%peut_editer_onde()%')
     OR has_table_privilege('anon', 'public.onde_numeros', 'INSERT') OR has_table_privilege('anon', 'public.onde_numeros', 'UPDATE') THEN
    RAISE EXCEPTION 'ECHEC : règles d''accès des numéros';
  END IF;
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  IF public.peut_editer_onde() THEN RAISE EXCEPTION 'ECHEC : un visiteur peut éditer L''Onde'; END IF;
  INSERT INTO auth.users (id, email, aud, role) VALUES (membre, 'onde-gabarit-membre@exemple.invalid', 'authenticated', 'authenticated');
  PERFORM set_config('request.jwt.claims', json_build_object('sub', membre::text, 'role', 'authenticated')::text, true);
  IF public.peut_editer_onde() THEN RAISE EXCEPTION 'ECHEC : un membre sans rôle peut éditer L''Onde'; END IF;

  -- Éditeur·ice fictif·ve : blocs acceptés et nettoyés
  INSERT INTO auth.users (id, email, aud, role) VALUES (editeur, 'onde-gabarit-editeur@exemple.invalid', 'authenticated', 'authenticated');
  INSERT INTO public.user_roles (user_id, role) VALUES (editeur, 'editeur');
  PERFORM set_config('request.jwt.claims', json_build_object('sub', editeur::text, 'role', 'authenticated')::text, true);
  INSERT INTO public.onde_numeros (numero, mois, titre, chapeau, blocs, statut)
    VALUES (9002, '2030-02-01', 'Essai', '', jsonb_build_array(reseau, evts, galerie), 'brouillon')
    RETURNING id INTO nid;

  -- « Podcasts du réseau » : identifiants en minuscules, doublon retiré, aucun HTML, champs inconnus écartés
  SELECT blocs->0 INTO b FROM public.onde_numeros WHERE id = nid;
  IF jsonb_array_length(b->'podcasts') <> 2 OR b->'podcasts'->0->>'podcast_id' <> p1 OR b->'podcasts'->1->>'podcast_id' <> p2
     OR b->'podcasts'->0->>'texte' <> 'Invitée de la matinale' OR b->'podcasts'->0->>'lien' <> 'https://exemple.invalid/replay'
     OR b->'podcasts'->0 ? 'nom' OR b->'podcasts'->1 ? 'texte' OR b->'podcasts'->1 ? 'lien'
     OR b->>'titre' <> 'Le réseau à l''antenne' OR b->>'texte' <> 'Une intro propre.' THEN
    RAISE EXCEPTION 'ECHEC : bloc « Podcasts du réseau » mal nettoyé %', b;
  END IF;

  -- « Événements de l'agenda » : titre et texte facultatifs, mêmes règles que le bloc Texte (balises retirées, lien dangereux désamorcé)
  SELECT blocs->1 INTO b FROM public.onde_numeros WHERE id = nid;
  IF b->>'titre' <> 'Deux villes' OR b->>'texte' LIKE '%<script%' OR b->>'texte' LIKE '%javascript:%' OR b->>'texte' NOT LIKE 'Une **intro** %' THEN
    RAISE EXCEPTION 'ECHEC : titre ou texte du bloc Événements mal nettoyé %', b;
  END IF;

  -- « Photo ou galerie » : légende sans HTML
  SELECT blocs->2 INTO b FROM public.onde_numeros WHERE id = nid;
  IF b->>'legende' <> 'Photos : Camille Durand' THEN RAISE EXCEPTION 'ECHEC : légende mal nettoyée %', b; END IF;

  -- Champs facultatifs : absents, le bloc est accepté tel quel
  UPDATE public.onde_numeros SET blocs = jsonb_build_array(evts - 'titre' - 'texte', galerie - 'legende') WHERE id = nid;
  SELECT blocs INTO b FROM public.onde_numeros WHERE id = nid;
  IF b->0 ? 'titre' OR b->0 ? 'texte' OR b->1 ? 'legende' THEN RAISE EXCEPTION 'ECHEC : champ facultatif inventé %', b; END IF;

  -- Lien « Réécouter » : https seulement (pas de http, pas de javascript:, pas de page du site)
  FOREACH b IN ARRAY ARRAY['"http://exemple.invalid"'::jsonb, '"javascript:alert(1)"'::jsonb, '"/agenda"'::jsonb, '"https://exemple.invalid/a b"'::jsonb, '"https://exemple.invalid/a\"b"'::jsonb] LOOP
    ok := false;
    BEGIN
      UPDATE public.onde_numeros SET blocs = jsonb_build_array(reseau || jsonb_build_object('podcasts', jsonb_build_array(jsonb_build_object('podcast_id', p1, 'lien', b)))) WHERE id = nid;
    EXCEPTION WHEN OTHERS THEN ok := SQLSTATE = 'P0001';
    END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : lien « Réécouter » accepté %', b; END IF;
  END LOOP;

  -- Identifiants de fiche au bon format, 6 fiches au plus, liste bien formée
  FOREACH b IN ARRAY ARRAY[
    jsonb_build_array(jsonb_build_object('podcast_id', 'pas-un-identifiant')),
    jsonb_build_array(jsonb_build_object('podcast_id', p1 || ''' OR 1=1')),
    jsonb_build_array(jsonb_build_object('texte', 'sans fiche')),
    jsonb_build_array(to_jsonb(p1)),
    to_jsonb('pas une liste'::text),
    (SELECT jsonb_agg(jsonb_build_object('podcast_id', gen_random_uuid()::text)) FROM generate_series(1, 7))
  ] LOOP
    ok := false;
    BEGIN
      UPDATE public.onde_numeros SET blocs = jsonb_build_array(reseau || jsonb_build_object('podcasts', b)) WHERE id = nid;
    EXCEPTION WHEN OTHERS THEN ok := SQLSTATE = 'P0001';
    END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : liste de podcasts acceptée %', b; END IF;
  END LOOP;

  -- Longueurs : texte court 200, titre 120, texte d'introduction 1 500 (réseau) et 5 000 (événements), légende 200
  FOREACH b IN ARRAY ARRAY[
    reseau || jsonb_build_object('podcasts', jsonb_build_array(jsonb_build_object('podcast_id', p1, 'texte', repeat('a', 201)))),
    reseau || jsonb_build_object('titre', repeat('a', 121)),
    reseau || jsonb_build_object('texte', repeat('a', 1501)),
    evts || jsonb_build_object('titre', repeat('a', 121)),
    evts || jsonb_build_object('texte', repeat('a', 5001)),
    galerie || jsonb_build_object('legende', repeat('a', 201))
  ] LOOP
    ok := false;
    BEGIN
      UPDATE public.onde_numeros SET blocs = jsonb_build_array(b) WHERE id = nid;
    EXCEPTION WHEN OTHERS THEN ok := SQLSTATE = 'P0001';
    END;
    IF NOT ok THEN RAISE EXCEPTION 'ECHEC : champ trop long accepté %', left(b::text, 120); END IF;
  END LOOP;
  -- … et les longueurs maximales passent
  UPDATE public.onde_numeros SET blocs = jsonb_build_array(
    reseau || jsonb_build_object('podcasts', jsonb_build_array(jsonb_build_object('podcast_id', p1, 'texte', repeat('a', 200)))),
    galerie || jsonb_build_object('legende', repeat('a', 200))) WHERE id = nid;

  -- Au moins un podcast à la publication
  ok := false;
  BEGIN
    UPDATE public.onde_numeros SET blocs = jsonb_build_array(reseau || jsonb_build_object('podcasts', '[]'::jsonb)), statut = 'publie',
      titre = 'Essai', chapeau = 'Chapeau', couverture_alt = 'Alt' WHERE id = nid;
  EXCEPTION WHEN OTHERS THEN ok := SQLSTATE = 'P0001';
  END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : publication sans podcast acceptée'; END IF;

  -- Un membre sans rôle ne modifie pas le numéro (règles d'accès inchangées)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', membre::text, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.onde_numeros SET titre = 'Piraté' WHERE id = nid;
  IF FOUND THEN RAISE EXCEPTION 'ECHEC : un membre sans rôle a modifié un numéro'; END IF;
  RESET ROLE;

  -- La lecture publique de l'annuaire ne renvoie que des fiches visibles (le bloc s'appuie sur elle)
  IF EXISTS (SELECT 1 FROM public.podcasts_publics v WHERE NOT public.podcast_visible(v.id)) THEN
    RAISE EXCEPTION 'ECHEC : la vue publique de l''annuaire montre une fiche non visible';
  END IF;

  RAISE EXCEPTION 'ONDE_GABARIT_OK';
END $$;
