ALTER TABLE public.recensement_reglages
  ADD COLUMN seuil_compteur integer NOT NULL DEFAULT 50 CHECK (seuil_compteur BETWEEN 0 AND 100000);

CREATE OR REPLACE FUNCTION public.recensement_etat() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('ouvert', ouvert, 'message', message_ferme, 'seuil', seuil_compteur) FROM public.recensement_reglages WHERE id
$$;

DROP FUNCTION public.recensement_admin_reglages(boolean, text, text);
CREATE FUNCTION public.recensement_admin_reglages(_ouvert boolean, _message text, _lien_outremer text, _seuil integer) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  a uuid := public.recensement_exiger_admin();
  msg text := public.recensement_texte(_message, 500);
  nouveau_lien text := nullif(btrim(coalesce(_lien_outremer, '')), '');
BEGIN
  IF _ouvert IS NULL THEN RAISE EXCEPTION 'Indique si le questionnaire est ouvert ou fermé.' USING ERRCODE = 'P0001'; END IF;
  IF msg IS NULL THEN RAISE EXCEPTION 'Écris le message affiché quand le questionnaire est fermé.' USING ERRCODE = 'P0001'; END IF;
  IF _seuil IS NULL OR _seuil < 0 OR _seuil > 100000 THEN RAISE EXCEPTION 'Le seuil du compteur doit être un nombre entre 0 et 100 000.' USING ERRCODE = 'P0001'; END IF;
  IF nouveau_lien IS NOT NULL AND NOT public.recensement_lien_ok(nouveau_lien) THEN RAISE EXCEPTION 'Le lien doit être une adresse complète, qui commence par https://.' USING ERRCODE = 'P0001'; END IF;
  UPDATE public.recensement_reglages SET ouvert = _ouvert, message_ferme = msg, seuil_compteur = _seuil, modifie_par = a, updated_at = now() WHERE id;
  UPDATE public.recensement_reseaux r SET lien = nouveau_lien WHERE r.slug = 'outremer';
END $$;
REVOKE ALL ON FUNCTION public.recensement_admin_reglages(boolean, text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recensement_admin_reglages(boolean, text, text, integer) TO authenticated;