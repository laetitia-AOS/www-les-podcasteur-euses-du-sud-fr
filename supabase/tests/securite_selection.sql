-- Tests fictifs uniquement ; l'exception finale annule toute écriture.
DO $$
DECLARE j uuid; s text; ok boolean;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='avis' AND cmd IN ('INSERT','ALL') AND roles && ARRAY['anon','authenticated']::name[]) THEN RAISE EXCEPTION 'ECHEC : insertion publique des avis'; END IF;
  PERFORM public.onde_inscrire('Test', 'securite-20261201@exemple.invalid', true, 'onde', 'Fictif');
  SELECT statut, jeton INTO s,j FROM public.onde_abonnes WHERE email='securite-20261201@exemple.invalid';
  IF s <> 'actif' THEN RAISE EXCEPTION 'ECHEC : inscription non active'; END IF;
  PERFORM public.onde_desinscrire(j);
  PERFORM public.onde_inscrire('Test', 'securite-20261201@exemple.invalid', true, 'onde', 'Fictif');
  IF (SELECT statut FROM public.onde_abonnes WHERE jeton=j) <> 'desinscrit' THEN RAISE EXCEPTION 'ECHEC : réabonnement public'; END IF;
  IF (SELECT desinscrit_le FROM public.onde_abonnes WHERE jeton=j) IS NULL THEN RAISE EXCEPTION 'ECHEC : retrait du consentement effacé'; END IF;
  IF public.onde_reinscrire(j) <> 'actif' THEN RAISE EXCEPTION 'ECHEC : lien personnel'; END IF;
  ok := false;
  BEGIN PERFORM public.onde_inscrire('Test','autre-securite@exemple.invalid',false,'onde'); EXCEPTION WHEN OTHERS THEN ok:=true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC : accord absent'; END IF;
  RAISE EXCEPTION 'SECURITE_SELECTION_OK_ROLLBACK';
END $$;