-- « On se compte » : réseaux de portée nationale (« France entière »), jamais utilisés pour l'orientation régionale.
ALTER TABLE public.recensement_reseaux ADD COLUMN portee text NOT NULL DEFAULT 'regionale';
ALTER TABLE public.recensement_reseaux ADD CONSTRAINT recensement_reseaux_portee_check
  CHECK (portee IN ('regionale', 'nationale') AND (portee = 'regionale' OR cardinality(regions) = 0));

DROP FUNCTION public.recensement_reseaux_publics();
CREATE FUNCTION public.recensement_reseaux_publics()
RETURNS TABLE(nom text, regions text[], ville text, lien text, role text, logo text, portee text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT x.nom, x.regions, x.ville, x.lien, x.role, x.logo, x.portee FROM public.recensement_reseaux x WHERE x.statut IN ('signale', 'partenaire')
  ORDER BY CASE x.role WHEN 'co_porteur' THEN 0 WHEN 'partenaire' THEN 1 ELSE 2 END, lower(x.nom)
$$;
REVOKE ALL ON FUNCTION public.recensement_reseaux_publics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recensement_reseaux_publics() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.recensement_signaler_reseau(_d jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n text := public.recensement_texte(_d->>'nom', 160);
  po text := coalesce(nullif(_d->>'portee', ''), 'regionale');
  regs text[] := public.recensement_liste(_d->'regions');
  rel text := _d->>'relation';
  l text := nullif(btrim(coalesce(_d->>'lien', '')), '');
  c_nom text; c_email text; c_tel text;
  base text;
BEGIN
  IF n IS NULL THEN RAISE EXCEPTION 'Indique le nom du réseau.' USING ERRCODE = 'P0001'; END IF;
  IF po NOT IN ('regionale', 'nationale') THEN RAISE EXCEPTION 'Précise si le réseau est national ou régional.' USING ERRCODE = 'P0001'; END IF;
  -- Réseau national : France entière, aucune liste de régions n'est gardée.
  IF po = 'nationale' THEN regs := '{}'::text[];
  ELSIF cardinality(regs) = 0 OR NOT regs <@ public.recensement_regions() THEN RAISE EXCEPTION 'Choisis au moins une région couverte par le réseau.' USING ERRCODE = 'P0001'; END IF;
  IF l IS NULL OR NOT public.recensement_lien_ok(l) THEN RAISE EXCEPTION 'Indique le lien du réseau (site, Instagram ou LinkedIn) : une adresse complète, qui commence par https://.' USING ERRCODE = 'P0001'; END IF;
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
  INSERT INTO public.recensement_reseaux (nom, slug, portee, regions, ville, lien, contact_nom, contact_email, contact_telephone, relation, role, statut)
  VALUES (n, base || '-' || substr(md5(gen_random_uuid()::text), 1, 6), po, regs, public.recensement_texte(_d->>'ville', 120),
    l, c_nom, c_email, c_tel, rel, 'signale', 'en_attente');
END $$;
REVOKE ALL ON FUNCTION public.recensement_signaler_reseau(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recensement_signaler_reseau(jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.recensement_admin_reseau(_id uuid, _d jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n text; po text; regs text[]; v text; l text; ro text; st text; ch timestamptz; c_nom text; c_email text; c_tel text;
  base text; s text; i int := 1; res uuid;
BEGIN
  PERFORM public.recensement_exiger_admin();
  IF _d IS NULL OR jsonb_typeof(_d) <> 'object' THEN RAISE EXCEPTION 'Formulaire illisible.' USING ERRCODE = 'P0001'; END IF;
  n := public.recensement_texte(_d->>'nom', 160);
  po := coalesce(nullif(_d->>'portee', ''), 'regionale');
  regs := public.recensement_liste(_d->'regions');
  v := public.recensement_texte(_d->>'ville', 120);
  l := nullif(btrim(coalesce(_d->>'lien', '')), '');
  ro := coalesce(nullif(_d->>'role', ''), 'signale');
  st := coalesce(nullif(_d->>'statut', ''), 'signale');
  c_nom := public.recensement_texte(_d->>'contact_nom', 120);
  c_email := nullif(lower(btrim(coalesce(_d->>'contact_email', ''))), '');
  c_tel := nullif(btrim(coalesce(_d->>'contact_telephone', '')), '');
  IF n IS NULL THEN RAISE EXCEPTION 'Indique le nom du réseau.' USING ERRCODE = 'P0001'; END IF;
  IF po NOT IN ('regionale', 'nationale') THEN RAISE EXCEPTION 'Portée inconnue.' USING ERRCODE = 'P0001'; END IF;
  -- Réseau national : France entière, aucune liste de régions n'est gardée.
  IF po = 'nationale' THEN regs := '{}'::text[];
  ELSIF cardinality(regs) = 0 OR NOT regs <@ public.recensement_regions() THEN RAISE EXCEPTION 'Choisis au moins une région couverte par le réseau.' USING ERRCODE = 'P0001'; END IF;
  IF l IS NOT NULL AND NOT public.recensement_lien_ok(l) THEN RAISE EXCEPTION 'Le lien doit être une adresse complète, qui commence par https://.' USING ERRCODE = 'P0001'; END IF;
  IF ro NOT IN ('co_porteur', 'partenaire', 'signale') THEN RAISE EXCEPTION 'Rôle inconnu.' USING ERRCODE = 'P0001'; END IF;
  IF st NOT IN ('en_attente', 'signale', 'partenaire', 'refuse') THEN RAISE EXCEPTION 'Statut inconnu.' USING ERRCODE = 'P0001'; END IF;
  -- Rôle et statut vont ensemble : co-porteur et partenaire sont au statut « partenaire », les autres sont de simples réseaux signalés.
  IF ro IN ('co_porteur', 'partenaire') THEN st := 'partenaire'; ELSIF st = 'partenaire' THEN ro := 'partenaire'; END IF;
  IF c_email IS NOT NULL AND c_email !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$' THEN RAISE EXCEPTION 'Adresse e-mail du contact invalide.' USING ERRCODE = 'P0001'; END IF;
  IF c_tel IS NOT NULL AND c_tel !~ '^[0-9+ ().-]{6,30}$' THEN RAISE EXCEPTION 'Numéro de téléphone du contact invalide.' USING ERRCODE = 'P0001'; END IF;
  IF nullif(_d->>'charte', '') IS NOT NULL THEN
    BEGIN ch := ((_d->>'charte')::date + time '12:00') AT TIME ZONE 'Europe/Paris';
    EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'Date d''acceptation de la charte invalide.' USING ERRCODE = 'P0001'; END;
    IF ch > now() + interval '1 day' THEN RAISE EXCEPTION 'La date d''acceptation de la charte ne peut pas être dans le futur.' USING ERRCODE = 'P0001'; END IF;
  END IF;
  IF ro = 'partenaire' AND ch IS NULL THEN RAISE EXCEPTION 'Indique la date d''acceptation de la charte pour passer ce réseau en partenaire.' USING ERRCODE = 'P0001'; END IF;
  IF ro = 'signale' THEN ch := NULL; END IF;
  IF EXISTS (SELECT 1 FROM public.recensement_reseaux WHERE lower(nom) = lower(n) AND id IS DISTINCT FROM _id) THEN
    RAISE EXCEPTION 'Un réseau porte déjà ce nom.' USING ERRCODE = 'P0001';
  END IF;

  IF _id IS NULL THEN
    base := btrim(left(regexp_replace(translate(lower(n), 'àâäáãéèêëíìîïóòôöõúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'), '[^a-z0-9]+', '-', 'g'), 40), '-');
    IF base = '' OR base = 'direct' THEN base := 'reseau'; END IF;
    s := base;
    WHILE EXISTS (SELECT 1 FROM public.recensement_reseaux WHERE slug = s) LOOP i := i + 1; s := base || '-' || i; END LOOP;
    INSERT INTO public.recensement_reseaux (nom, slug, portee, regions, ville, lien, contact_nom, contact_email, contact_telephone, relation, role, statut, charte_acceptee_le)
    VALUES (n, s, po, regs, v, l, c_nom, c_email, c_tel, 'admin', ro, st, ch) RETURNING id INTO res;
  ELSE
    UPDATE public.recensement_reseaux SET nom = n, portee = po, regions = regs, ville = v, lien = l, contact_nom = c_nom, contact_email = c_email,
      contact_telephone = c_tel, role = ro, statut = st, charte_acceptee_le = ch WHERE id = _id RETURNING id INTO res;
    IF res IS NULL THEN RAISE EXCEPTION 'Réseau introuvable.' USING ERRCODE = 'P0001'; END IF;
  END IF;
  RETURN res;
END $$;

CREATE OR REPLACE FUNCTION public.recensement_admin_fiche(_id uuid, _statut text, _orientation text, _reseau text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r text := '';
BEGIN
  PERFORM public.recensement_exiger_admin();
  IF _statut IS NULL OR _statut NOT IN ('en_attente', 'publie', 'refuse') THEN RAISE EXCEPTION 'Statut inconnu.' USING ERRCODE = 'P0001'; END IF;
  IF _orientation IS NULL OR _orientation NOT IN ('pds', 'outremer', 'reseau', 'aucun') THEN RAISE EXCEPTION 'Orientation inconnue.' USING ERRCODE = 'P0001'; END IF;
  IF _orientation = 'reseau' THEN
    r := lower(btrim(coalesce(_reseau, '')));
    -- Un réseau national n'oriente jamais une fiche : l'orientation est régionale.
    IF NOT EXISTS (SELECT 1 FROM public.recensement_reseaux WHERE slug = r AND statut = 'partenaire' AND portee = 'regionale') THEN
      RAISE EXCEPTION 'Choisis un réseau partenaire régional.' USING ERRCODE = 'P0001';
    END IF;
  END IF;
  UPDATE public.recensement_visibles SET statut = _statut, orientation = _orientation, reseau_oriente = r WHERE id = _id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Fiche introuvable.' USING ERRCODE = 'P0001'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.recensement_rendre_visible(_d jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  reg text := nullif(_d->>'region', '');
  orient text := 'aucun';
  r record;
  r_slug text := ''; r_nom text; r_lien text;
BEGIN
  IF _d IS NULL OR jsonb_typeof(_d) <> 'object' OR (_d->>'consentement') IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'Coche la case d''accord pour envoyer le formulaire.' USING ERRCODE = 'P0001';
  END IF;
  IF reg IS NULL OR NOT (reg = ANY (public.recensement_regions())) THEN RAISE EXCEPTION 'Choisis ta région.' USING ERRCODE = 'P0001'; END IF;
  IF reg = ANY (ARRAY['provence-alpes-cote-d-azur','corse','monaco']) THEN
    orient := 'pds';
  ELSIF reg = ANY (ARRAY['guadeloupe','martinique','guyane','la-reunion','mayotte','polynesie-francaise','nouvelle-caledonie','saint-martin','saint-barthelemy','saint-pierre-et-miquelon','wallis-et-futuna']) THEN
    orient := 'outremer';
    SELECT nom, lien INTO r_nom, r_lien FROM public.recensement_reseaux WHERE slug = 'outremer' AND statut = 'partenaire';
  ELSE
    -- Seuls les réseaux régionaux orientent : un réseau national n'est jamais retenu.
    SELECT slug, nom, lien INTO r FROM public.recensement_reseaux
      WHERE statut = 'partenaire' AND portee = 'regionale' AND reg = ANY (regions) AND slug NOT IN ('pds', 'outremer') ORDER BY created_at, slug LIMIT 1;
    IF FOUND THEN orient := 'reseau'; r_slug := r.slug; r_nom := r.nom; r_lien := r.lien; END IF;
  END IF;
  INSERT INTO public.recensement_visibles (nom, nom_podcast, lien_ecoute, region, email, telephone, consentement, orientation, reseau_oriente)
  VALUES (public.recensement_texte(_d->>'nom', 120), public.recensement_texte(_d->>'nom_podcast', 160), btrim(_d->>'lien_ecoute'), reg,
    lower(btrim(_d->>'email')), nullif(btrim(coalesce(_d->>'telephone', '')), ''), true, orient, r_slug);
  RETURN jsonb_build_object('orientation', orient, 'reseau_nom', r_nom, 'reseau_lien', r_lien);
END $$;