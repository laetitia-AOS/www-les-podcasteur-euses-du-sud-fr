CREATE OR REPLACE FUNCTION public.recensement_admin_reglages(_ouvert boolean, _message text, _lien_outremer text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  a uuid := public.recensement_exiger_admin();
  msg text := public.recensement_texte(_message, 500);
  nouveau_lien text := nullif(btrim(coalesce(_lien_outremer, '')), '');
BEGIN
  IF _ouvert IS NULL THEN RAISE EXCEPTION 'Indique si le questionnaire est ouvert ou fermé.' USING ERRCODE = 'P0001'; END IF;
  IF msg IS NULL THEN RAISE EXCEPTION 'Écris le message affiché quand le questionnaire est fermé.' USING ERRCODE = 'P0001'; END IF;
  IF nouveau_lien IS NOT NULL AND NOT public.recensement_lien_ok(nouveau_lien) THEN RAISE EXCEPTION 'Le lien doit être une adresse complète, qui commence par https://.' USING ERRCODE = 'P0001'; END IF;
  UPDATE public.recensement_reglages SET ouvert = _ouvert, message_ferme = msg, modifie_par = a, updated_at = now() WHERE id;
  UPDATE public.recensement_reseaux r SET lien = nouveau_lien WHERE r.slug = 'outremer';
END $$;
REVOKE ALL ON FUNCTION public.recensement_admin_reglages(boolean, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recensement_admin_reglages(boolean, text, text) TO authenticated;