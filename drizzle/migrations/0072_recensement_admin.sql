-- « On se compte », lot 3 : administration, exports journalisés, réglages. Chaque action vérifie le rôle admin dans la base.

CREATE FUNCTION public.recensement_lien_ok(_l text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT _l IS NOT NULL AND char_length(_l) <= 500 AND _l ~* '^https?://[^[:space:]<>"''`\\]+\.[^[:space:]<>"''`\\]+$'
$$;

-- Refuse toute personne qui n'est pas admin (appelée seulement par les fonctions ci-dessous).
CREATE FUNCTION public.recensement_exiger_admin() RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Réservé aux admins.' USING ERRCODE = '42501';
  END IF;
  RETURN auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.recensement_exiger_admin() FROM PUBLIC, anon, authenticated;

-- Réglages : une seule ligne, aucun accès direct.
CREATE TABLE public.recensement_reglages (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  ouvert boolean NOT NULL DEFAULT true,
  message_ferme text NOT NULL DEFAULT 'Le questionnaire est fermé pour le moment. Merci à toutes les personnes qui ont répondu.' CHECK (char_length(message_ferme) BETWEEN 1 AND 500),
  modifie_par uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.recensement_reglages FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.recensement_reglages TO service_role;
ALTER TABLE public.recensement_reglages ENABLE ROW LEVEL SECURITY;
INSERT INTO public.recensement_reglages DEFAULT VALUES;

-- Journal des exports : qui, quand, quoi. Lecture admin seulement, écriture par la fonction d'export seulement.
CREATE TABLE public.recensement_exports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL,
  admin_email text,
  type text NOT NULL CHECK (type IN ('reponses', 'visibles', 'emails')),
  filtres jsonb NOT NULL DEFAULT '{}'::jsonb,
  lignes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX recensement_exports_date_idx ON public.recensement_exports (created_at DESC);
REVOKE ALL ON public.recensement_exports FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.recensement_exports TO authenticated;
GRANT ALL ON public.recensement_exports TO service_role;
ALTER TABLE public.recensement_exports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins lisent le journal des exports du recensement" ON public.recensement_exports
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Lecture publique : ouvert ou fermé, et le message à afficher.
CREATE FUNCTION public.recensement_etat() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('ouvert', ouvert, 'message', message_ferme) FROM public.recensement_reglages WHERE id
$$;
REVOKE ALL ON FUNCTION public.recensement_etat() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recensement_etat() TO anon, authenticated, service_role;

-- Questionnaire fermé : aucune réponse n'entre, quel que soit le chemin.
CREATE FUNCTION public.guard_recensement_reponses() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record;
BEGIN
  SELECT ouvert, message_ferme INTO r FROM public.recensement_reglages WHERE id;
  IF FOUND AND NOT r.ouvert THEN RAISE EXCEPTION '%', r.message_ferme USING ERRCODE = 'P0001'; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_recensement_reponses() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER guard_recensement_reponses BEFORE INSERT ON public.recensement_reponses
  FOR EACH ROW EXECUTE FUNCTION public.guard_recensement_reponses();

CREATE FUNCTION public.recensement_admin_reglages(_ouvert boolean, _message text, _lien_outremer text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  a uuid := public.recensement_exiger_admin();
  msg text := public.recensement_texte(_message, 500);
  lien text := nullif(btrim(coalesce(_lien_outremer, '')), '');
BEGIN
  IF _ouvert IS NULL THEN RAISE EXCEPTION 'Indique si le questionnaire est ouvert ou fermé.' USING ERRCODE = 'P0001'; END IF;
  IF msg IS NULL THEN RAISE EXCEPTION 'Écris le message affiché quand le questionnaire est fermé.' USING ERRCODE = 'P0001'; END IF;
  IF lien IS NOT NULL AND NOT public.recensement_lien_ok(lien) THEN RAISE EXCEPTION 'Le lien doit être une adresse complète, qui commence par https://.' USING ERRCODE = 'P0001'; END IF;
  UPDATE public.recensement_reglages SET ouvert = _ouvert, message_ferme = msg, modifie_par = a, updated_at = now() WHERE id;
  UPDATE public.recensement_reseaux SET lien = lien WHERE slug = 'outremer';
END $$;

-- Fiche « Être visible » : publier, refuser, remettre en attente, corriger l'orientation.
CREATE FUNCTION public.recensement_admin_fiche(_id uuid, _statut text, _orientation text, _reseau text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r text := '';
BEGIN
  PERFORM public.recensement_exiger_admin();
  IF _statut IS NULL OR _statut NOT IN ('en_attente', 'publie', 'refuse') THEN RAISE EXCEPTION 'Statut inconnu.' USING ERRCODE = 'P0001'; END IF;
  IF _orientation IS NULL OR _orientation NOT IN ('pds', 'outremer', 'reseau', 'aucun') THEN RAISE EXCEPTION 'Orientation inconnue.' USING ERRCODE = 'P0001'; END IF;
  IF _orientation = 'reseau' THEN
    r := lower(btrim(coalesce(_reseau, '')));
    IF NOT EXISTS (SELECT 1 FROM public.recensement_reseaux WHERE slug = r AND statut = 'partenaire') THEN
      RAISE EXCEPTION 'Choisis un réseau partenaire.' USING ERRCODE = 'P0001';
    END IF;
  END IF;
  UPDATE public.recensement_visibles SET statut = _statut, orientation = _orientation, reseau_oriente = r WHERE id = _id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Fiche introuvable.' USING ERRCODE = 'P0001'; END IF;
END $$;

-- Réseau : création (_id vide) ou modification. L'identifiant du lien de diffusion ne change jamais après la création.
CREATE FUNCTION public.recensement_admin_reseau(_id uuid, _d jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n text; regs text[]; v text; l text; ro text; st text; ch timestamptz; c_nom text; c_email text; c_tel text;
  base text; s text; i int := 1; res uuid;
BEGIN
  PERFORM public.recensement_exiger_admin();
  IF _d IS NULL OR jsonb_typeof(_d) <> 'object' THEN RAISE EXCEPTION 'Formulaire illisible.' USING ERRCODE = 'P0001'; END IF;
  n := public.recensement_texte(_d->>'nom', 160);
  regs := public.recensement_liste(_d->'regions');
  v := public.recensement_texte(_d->>'ville', 120);
  l := nullif(btrim(coalesce(_d->>'lien', '')), '');
  ro := coalesce(nullif(_d->>'role', ''), 'signale');
  st := coalesce(nullif(_d->>'statut', ''), 'signale');
  c_nom := public.recensement_texte(_d->>'contact_nom', 120);
  c_email := nullif(lower(btrim(coalesce(_d->>'contact_email', ''))), '');
  c_tel := nullif(btrim(coalesce(_d->>'contact_telephone', '')), '');
  IF n IS NULL THEN RAISE EXCEPTION 'Indique le nom du réseau.' USING ERRCODE = 'P0001'; END IF;
  IF cardinality(regs) = 0 OR NOT regs <@ public.recensement_regions() THEN RAISE EXCEPTION 'Choisis au moins une région couverte par le réseau.' USING ERRCODE = 'P0001'; END IF;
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
    INSERT INTO public.recensement_reseaux (nom, slug, regions, ville, lien, contact_nom, contact_email, contact_telephone, relation, role, statut, charte_acceptee_le)
    VALUES (n, s, regs, v, l, c_nom, c_email, c_tel, 'admin', ro, st, ch) RETURNING id INTO res;
  ELSE
    UPDATE public.recensement_reseaux SET nom = n, regions = regs, ville = v, lien = l, contact_nom = c_nom, contact_email = c_email,
      contact_telephone = c_tel, role = ro, statut = st, charte_acceptee_le = ch WHERE id = _id RETURNING id INTO res;
    IF res IS NULL THEN RAISE EXCEPTION 'Réseau introuvable.' USING ERRCODE = 'P0001'; END IF;
  END IF;
  RETURN res;
END $$;

-- Tableau de bord : uniquement des nombres (et les noms de réseaux cités à la question 23).
CREATE FUNCTION public.recensement_admin_bilan(_region text DEFAULT NULL, _reseau text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  reg text := nullif(btrim(coalesce(_region, '')), '');
  rel text := nullif(btrim(coalesce(_reseau, '')), '');
  hors text[] := ARRAY['id', 'created_at', 'reseau_nom', 'commentaire', 'departement', 'reseau_relais', 'region'];
BEGIN
  PERFORM public.recensement_exiger_admin();
  RETURN (
    WITH f AS MATERIALIZED (
      SELECT * FROM public.recensement_reponses r WHERE (reg IS NULL OR r.region = reg) AND (rel IS NULL OR r.reseau_relais = rel)
    ),
    champs AS (SELECT e.key AS col, e.value AS val FROM f, LATERAL jsonb_each(to_jsonb(f) - hors) e),
    kv AS (
      SELECT c.col, x.v FROM champs c,
        LATERAL jsonb_array_elements_text(CASE jsonb_typeof(c.val) WHEN 'array' THEN c.val WHEN 'null' THEN '[]'::jsonb ELSE jsonb_build_array(c.val) END) x(v)
    ),
    q AS (SELECT t.col, jsonb_object_agg(t.v, t.n) AS choix FROM (SELECT col, v, count(*) AS n FROM kv GROUP BY col, v) t GROUP BY t.col),
    b AS (SELECT col, count(*) AS n FROM champs WHERE jsonb_typeof(val) <> 'null' AND val <> '[]'::jsonb GROUP BY col)
    SELECT jsonb_build_object(
      'total', (SELECT count(*) FROM f),
      'regions', coalesce((SELECT jsonb_object_agg(t.region, t.n) FROM (SELECT region, count(*) AS n FROM f GROUP BY region) t), '{}'::jsonb),
      'reseaux', coalesce((SELECT jsonb_object_agg(t.reseau_relais, t.n) FROM (SELECT reseau_relais, count(*) AS n FROM f GROUP BY reseau_relais) t), '{}'::jsonb),
      'jours', coalesce((SELECT jsonb_object_agg(t.created_at::text, t.n) FROM (SELECT created_at, count(*) AS n FROM f GROUP BY created_at) t), '{}'::jsonb),
      'questions', coalesce((SELECT jsonb_object_agg(q.col, q.choix) FROM q), '{}'::jsonb),
      'repondants', coalesce((SELECT jsonb_object_agg(b.col, b.n) FROM b), '{}'::jsonb),
      'reseaux_cites', coalesce((SELECT jsonb_object_agg(t.nom, t.n) FROM (SELECT min(reseau_nom) AS nom, count(*) AS n FROM f WHERE reseau_nom IS NOT NULL GROUP BY lower(reseau_nom) ORDER BY count(*) DESC LIMIT 100) t), '{}'::jsonb),
      'commentaires', (SELECT count(*) FROM f WHERE commentaire IS NOT NULL)
    )
  );
END $$;

-- Exports : chaque appel est noté dans le journal avant de renvoyer les lignes.
CREATE FUNCTION public.recensement_admin_export(_type text, _regions text[] DEFAULT NULL, _reseau text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  a uuid := public.recensement_exiger_admin();
  regs text[] := CASE WHEN cardinality(coalesce(_regions, '{}'::text[])) = 0 THEN NULL ELSE _regions END;
  rel text := nullif(btrim(coalesce(_reseau, '')), '');
  lignes jsonb;
BEGIN
  IF regs IS NOT NULL AND NOT regs <@ public.recensement_regions() THEN RAISE EXCEPTION 'Territoire inconnu.' USING ERRCODE = 'P0001'; END IF;
  IF _type = 'reponses' THEN
    SELECT coalesce(jsonb_agg(to_jsonb(r) - 'id' ORDER BY r.created_at, r.region), '[]'::jsonb) INTO lignes
    FROM public.recensement_reponses r WHERE (regs IS NULL OR r.region = ANY (regs)) AND (rel IS NULL OR r.reseau_relais = rel);
  ELSIF _type = 'visibles' THEN
    IF regs IS NULL THEN RAISE EXCEPTION 'Choisis un territoire.' USING ERRCODE = 'P0001'; END IF;
    rel := NULL;
    -- Les fiches refusées ne sont pas transmises.
    SELECT coalesce(jsonb_agg(jsonb_build_object('nom', v.nom, 'nom_podcast', v.nom_podcast, 'lien_ecoute', v.lien_ecoute, 'region', v.region,
      'email', v.email, 'telephone', v.telephone, 'statut', v.statut, 'created_at', v.created_at) ORDER BY v.created_at), '[]'::jsonb) INTO lignes
    FROM public.recensement_visibles v WHERE v.region = ANY (regs) AND v.statut <> 'refuse';
  ELSIF _type = 'emails' THEN
    regs := NULL; rel := NULL;
    SELECT coalesce(jsonb_agg(jsonb_build_object('email', e.email, 'created_at', e.created_at) ORDER BY e.created_at), '[]'::jsonb) INTO lignes
    FROM public.recensement_emails_resultats e;
  ELSE
    RAISE EXCEPTION 'Export inconnu.' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.recensement_exports (admin_id, admin_email, type, filtres, lignes)
  VALUES (a, (SELECT u.email FROM auth.users u WHERE u.id = a), _type,
    jsonb_strip_nulls(jsonb_build_object('regions', to_jsonb(regs), 'reseau', rel)), jsonb_array_length(lignes));
  RETURN lignes;
END $$;

REVOKE ALL ON FUNCTION public.recensement_admin_reglages(boolean, text, text), public.recensement_admin_fiche(uuid, text, text, text),
  public.recensement_admin_reseau(uuid, jsonb), public.recensement_admin_bilan(text, text), public.recensement_admin_export(text, text[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recensement_admin_reglages(boolean, text, text), public.recensement_admin_fiche(uuid, text, text, text),
  public.recensement_admin_reseau(uuid, jsonb), public.recensement_admin_bilan(text, text), public.recensement_admin_export(text, text[], text) TO authenticated;

-- Formulaire public « Ajoute ton réseau » : le lien devient obligatoire (la ville reste facultative).
CREATE OR REPLACE FUNCTION public.recensement_signaler_reseau(_d jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n text := public.recensement_texte(_d->>'nom', 160);
  regs text[] := public.recensement_liste(_d->'regions');
  rel text := _d->>'relation';
  l text := nullif(btrim(coalesce(_d->>'lien', '')), '');
  c_nom text; c_email text; c_tel text;
  base text;
BEGIN
  IF n IS NULL THEN RAISE EXCEPTION 'Indique le nom du réseau.' USING ERRCODE = 'P0001'; END IF;
  IF cardinality(regs) = 0 OR NOT regs <@ public.recensement_regions() THEN RAISE EXCEPTION 'Choisis au moins une région couverte par le réseau.' USING ERRCODE = 'P0001'; END IF;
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
  INSERT INTO public.recensement_reseaux (nom, slug, regions, ville, lien, contact_nom, contact_email, contact_telephone, relation, role, statut)
  VALUES (n, base || '-' || substr(md5(gen_random_uuid()::text), 1, 6), regs, public.recensement_texte(_d->>'ville', 120),
    l, c_nom, c_email, c_tel, rel, 'signale', 'en_attente');
END $$;
REVOKE ALL ON FUNCTION public.recensement_signaler_reseau(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recensement_signaler_reseau(jsonb) TO service_role;