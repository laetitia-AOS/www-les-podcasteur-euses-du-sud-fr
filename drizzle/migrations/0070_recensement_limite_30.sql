-- Recensement : 30 envois par heure et par empreinte (au lieu de 5), pour les réponses en groupe sur un même Wi-Fi.
CREATE OR REPLACE FUNCTION public.recensement_limite(_empreinte text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.recensement_empreintes WHERE created_at < now() - interval '24 hours';
  IF _empreinte IS NULL OR _empreinte !~ '^[0-9a-f]{64}$' THEN RETURN false; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(_empreinte));
  IF (SELECT count(*) FROM public.recensement_empreintes WHERE empreinte = _empreinte AND created_at > now() - interval '1 hour') >= 30 THEN
    RETURN false;
  END IF;
  INSERT INTO public.recensement_empreintes (empreinte) VALUES (_empreinte);
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.recensement_limite(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recensement_limite(text) TO service_role;