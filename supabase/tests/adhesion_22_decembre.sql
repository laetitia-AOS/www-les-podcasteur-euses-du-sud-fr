-- Année d'adhésion : un paiement daté du 22 décembre ou après (heure de Paris) compte pour l'année suivante.
-- Adresses fictives (@exemple.invalid). Tout est annulé par l'exception finale : rien n'est conservé en base.
-- Résultat attendu : « ADHESION_22_DECEMBRE_OK ». Exécuter avec l'outil de base de données privilégié.
DO $$
DECLARE
  a int; e timestamptz; i uuid;
BEGIN
  -- Droits inchangés : ni visiteur·ice ni membre n'appelle le déclencheur, un·e visiteur·ice n'appelle pas mon_adhesion,
  -- et aucune règle d'accès des deux tables ne s'adresse aux visiteur·ices (elles restent réservées aux admins connecté·es)
  IF has_function_privilege('anon', 'public.adhesion_echeance()', 'EXECUTE') OR has_function_privilege('authenticated', 'public.adhesion_echeance()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.mon_adhesion()', 'EXECUTE') THEN
    RAISE EXCEPTION 'ECHEC : fonctions d''adhésion ouvertes';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policy p WHERE p.polrelid IN ('public.adhesions'::regclass, 'public.adhesion_rattachements'::regclass)
       AND (0 = ANY(p.polroles) OR 'anon'::regrole::oid = ANY(p.polroles)))
     OR NOT (SELECT bool_and(c.relrowsecurity) FROM pg_class c WHERE c.oid IN ('public.adhesions'::regclass, 'public.adhesion_rattachements'::regclass)) THEN
    RAISE EXCEPTION 'ECHEC : accès public aux adhésions';
  END IF;

  -- 1. Sans adhésion, paiement le 23/12/2026 → 2027, échéance au 01/01/2028
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('adh22-1@exemple.invalid', 'active', '2026-12-23 12:00+01', 20)
    RETURNING annee, date_echeance INTO a, e;
  IF a IS DISTINCT FROM 2027 THEN RAISE EXCEPTION 'ECHEC 1 : année % au lieu de 2027', a; END IF;
  IF e IS DISTINCT FROM make_timestamptz(2028, 1, 1, 0, 0, 0, 'Europe/Paris') THEN RAISE EXCEPTION 'ECHEC 1 : échéance %', e; END IF;

  -- 2. À jour 2026, paiement le 23/12/2026 → 2027
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('adh22-2@exemple.invalid', 'active', '2026-03-01 12:00+01', 20) RETURNING annee INTO a;
  IF a IS DISTINCT FROM 2026 THEN RAISE EXCEPTION 'ECHEC 2 : première année % au lieu de 2026', a; END IF;
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('ADH22-2@exemple.invalid', 'active', '2026-12-23 12:00+01', 20) RETURNING annee INTO a;
  IF a IS DISTINCT FROM 2027 THEN RAISE EXCEPTION 'ECHEC 2 : année % au lieu de 2027', a; END IF;

  -- 3. Sans adhésion, paiement le 21/12/2026 → 2026 ; minuit à Paris le 22 fait la bascule
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('adh22-3@exemple.invalid', 'active', '2026-12-21 23:59+01', 20)
    RETURNING annee, date_echeance INTO a, e;
  IF a IS DISTINCT FROM 2026 THEN RAISE EXCEPTION 'ECHEC 3 : année % au lieu de 2026', a; END IF;
  IF e IS DISTINCT FROM make_timestamptz(2027, 1, 1, 0, 0, 0, 'Europe/Paris') THEN RAISE EXCEPTION 'ECHEC 3 : échéance %', e; END IF;
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('adh22-3b@exemple.invalid', 'active', '2026-12-21 23:30+00', 20) RETURNING annee INTO a;
  IF a IS DISTINCT FROM 2027 THEN RAISE EXCEPTION 'ECHEC 3 : 22 décembre 0 h 30 à Paris, année % au lieu de 2027', a; END IF;

  -- 4. Déjà couverte 2027 (année saisie à la main par un·e admin, conservée), paiement le 23/12/2026 → 2028
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('adh22-4@exemple.invalid', 'active', '2026-06-01 12:00+02', 20) RETURNING id INTO i;
  UPDATE public.adhesions SET annee = 2027 WHERE id = i RETURNING annee, date_echeance INTO a, e;
  IF a IS DISTINCT FROM 2027 OR e IS DISTINCT FROM make_timestamptz(2028, 1, 1, 0, 0, 0, 'Europe/Paris') THEN RAISE EXCEPTION 'ECHEC 4 : année saisie à la main non conservée (%)', a; END IF;
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('adh22-4@exemple.invalid', 'active', '2026-12-23 12:00+01', 20) RETURNING annee INTO a;
  IF a IS DISTINCT FROM 2028 THEN RAISE EXCEPTION 'ECHEC 4 : année % au lieu de 2028', a; END IF;

  -- 5. Paiement « à vérifier » daté du 23/12/2026, validé plus tard → 2027 (date du paiement, pas de la validation)
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('adh22-5@exemple.invalid', 'a_verifier', '2026-12-23 12:00+01', 20) RETURNING id, annee INTO i, a;
  IF a IS NOT NULL THEN RAISE EXCEPTION 'ECHEC 5 : année % attribuée avant validation', a; END IF;
  UPDATE public.adhesions SET statut = 'active' WHERE id = i RETURNING annee, date_echeance INTO a, e;
  IF a IS DISTINCT FROM 2027 THEN RAISE EXCEPTION 'ECHEC 5 : année % au lieu de 2027', a; END IF;
  IF e IS DISTINCT FROM make_timestamptz(2028, 1, 1, 0, 0, 0, 'Europe/Paris') THEN RAISE EXCEPTION 'ECHEC 5 : échéance %', e; END IF;

  -- Avant le 22 décembre, rien ne change : à jour 2026 qui repaie le 10/12/2026 → 2027 ; l'an d'après, la règle revient
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('adh22-6@exemple.invalid', 'active', '2026-02-01 12:00+01', 20);
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('adh22-6@exemple.invalid', 'active', '2026-12-10 12:00+01', 20) RETURNING annee INTO a;
  IF a IS DISTINCT FROM 2027 THEN RAISE EXCEPTION 'ECHEC 6 : année % au lieu de 2027', a; END IF;
  INSERT INTO public.adhesions (email, statut, date_adhesion, montant) VALUES ('adh22-7@exemple.invalid', 'active', '2027-12-22 09:00+01', 20) RETURNING annee INTO a;
  IF a IS DISTINCT FROM 2028 THEN RAISE EXCEPTION 'ECHEC 7 : année % au lieu de 2028', a; END IF;

  RAISE EXCEPTION 'ADHESION_22_DECEMBRE_OK';
END $$;
