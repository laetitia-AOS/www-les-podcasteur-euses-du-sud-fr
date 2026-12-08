-- « On se compte », lot 2 : signalement d'un réseau de podcasteurs par le formulaire public.
-- Toujours enregistré « en_attente » et « signale » : rien n'est affiché avant la validation d'un·e admin.
CREATE FUNCTION public.recensement_signaler_reseau(_d jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n text := public.recensement_texte(_d->>'nom', 160);
  regs text[] := public.recensement_liste(_d->'regions');
  rel text := _d->>'relation';
  c_nom text; c_email text; c_tel text;
  base text;
BEGIN
  IF n IS NULL THEN RAISE EXCEPTION 'Indique le nom du réseau.' USING ERRCODE = 'P0001'; END IF;
  IF cardinality(regs) = 0 OR NOT regs <@ public.recensement_regions() THEN RAISE EXCEPTION 'Choisis au moins une région couverte par le réseau.' USING ERRCODE = 'P0001'; END IF;
  IF rel IS NULL OR rel NOT IN ('anime', 'connait') THEN RAISE EXCEPTION 'Précise si tu animes ce réseau ou si tu le connais.' USING ERRCODE = 'P0001'; END IF;
  -- Le contact n'est gardé que pour la personne qui anime le réseau.
  IF rel = 'anime' THEN
    c_nom := public.recensement_texte(_d->>'contact_nom', 120);
    c_email := nullif(lower(btrim(coalesce(_d->>'contact_email', ''))), '');
    c_tel := nullif(btrim(coalesce(_d->>'contact_telephone', '')), '');
    IF c_nom IS NULL OR c_email IS NULL THEN RAISE EXCEPTION 'Indique ton nom et ton e-mail pour qu''on puisse te recontacter.' USING ERRCODE = 'P0001'; END IF;
  END IF;
  -- Réseau déjà connu sous ce nom : rien de plus n'est créé, et rien n'est signalé à la personne.
  IF EXISTS (SELECT 1 FROM public.recensement_reseaux WHERE lower(nom) = lower(n)) THEN RETURN; END IF;
  base := btrim(left(regexp_replace(translate(lower(n), 'àâäáãéèêëíìîïóòôöõúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'), '[^a-z0-9]+', '-', 'g'), 40), '-');
  IF base = '' THEN base := 'reseau'; END IF;
  INSERT INTO public.recensement_reseaux (nom, slug, regions, ville, lien, contact_nom, contact_email, contact_telephone, relation, role, statut)
  VALUES (n, base || '-' || substr(md5(gen_random_uuid()::text), 1, 6), regs, public.recensement_texte(_d->>'ville', 120),
    nullif(btrim(coalesce(_d->>'lien', '')), ''), c_nom, c_email, c_tel, rel, 'signale', 'en_attente');
END $$;

REVOKE ALL ON FUNCTION public.recensement_signaler_reseau(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recensement_signaler_reseau(jsonb) TO service_role;

-- Logo du co-porteur déjà présent sur le site (les autres logos se déposent depuis l'administration, lot 3).
UPDATE public.recensement_reseaux SET logo = '/logo-pds-email.png' WHERE slug = 'pds' AND logo IS NULL;