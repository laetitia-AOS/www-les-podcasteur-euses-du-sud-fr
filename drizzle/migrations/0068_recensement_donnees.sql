-- « On se compte » : recensement du podcast indépendant (lot 1 : données, règles d'accès, fonctions serveur).
-- Quatre tables jamais reliées entre elles + une table technique d'empreintes. Listes de choix : supabase/functions/_shared/recensement.ts.

CREATE FUNCTION public.recensement_regions() RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT ARRAY['auvergne-rhone-alpes','bourgogne-franche-comte','bretagne','centre-val-de-loire','corse','grand-est','hauts-de-france','ile-de-france','normandie','nouvelle-aquitaine','occitanie','pays-de-la-loire','provence-alpes-cote-d-azur','guadeloupe','martinique','guyane','la-reunion','mayotte','polynesie-francaise','nouvelle-caledonie','saint-martin','saint-barthelemy','saint-pierre-et-miquelon','wallis-et-futuna','monaco','etranger']
$$;

-- Un département n'est accepté que s'il appartient à la région choisie (régions à plusieurs départements seulement).
CREATE FUNCTION public.recensement_departement_valide(_region text, _departement text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT _departement IS NULL OR coalesce(CASE _region
    WHEN 'auvergne-rhone-alpes' THEN _departement = ANY (ARRAY['01','03','07','15','26','38','42','43','63','69','73','74'])
    WHEN 'bourgogne-franche-comte' THEN _departement = ANY (ARRAY['21','25','39','58','70','71','89','90'])
    WHEN 'bretagne' THEN _departement = ANY (ARRAY['22','29','35','56'])
    WHEN 'centre-val-de-loire' THEN _departement = ANY (ARRAY['18','28','36','37','41','45'])
    WHEN 'corse' THEN _departement = ANY (ARRAY['2A','2B'])
    WHEN 'grand-est' THEN _departement = ANY (ARRAY['08','10','51','52','54','55','57','67','68','88'])
    WHEN 'hauts-de-france' THEN _departement = ANY (ARRAY['02','59','60','62','80'])
    WHEN 'ile-de-france' THEN _departement = ANY (ARRAY['75','77','78','91','92','93','94','95'])
    WHEN 'normandie' THEN _departement = ANY (ARRAY['14','27','50','61','76'])
    WHEN 'nouvelle-aquitaine' THEN _departement = ANY (ARRAY['16','17','19','23','24','33','40','47','64','79','86','87'])
    WHEN 'occitanie' THEN _departement = ANY (ARRAY['09','11','12','30','31','32','34','46','48','65','66','81','82'])
    WHEN 'pays-de-la-loire' THEN _departement = ANY (ARRAY['44','49','53','72','85'])
    WHEN 'provence-alpes-cote-d-azur' THEN _departement = ANY (ARRAY['04','05','06','13','83','84'])
    ELSE false END, false)
$$;

-- Texte libre : sans balise ni caractère de contrôle, espaces resserrés, longueur bornée.
CREATE FUNCTION public.recensement_texte(_t text, _max int) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT nullif(btrim(left(btrim(regexp_replace(regexp_replace(coalesce(_t, ''), '[<>[:cntrl:]]', ' ', 'g'), '\s+', ' ', 'g')), _max)), '')
$$;

-- 1. Réponses anonymes : aucune colonne d'identité, date arrondie au jour.
CREATE TABLE public.recensement_reponses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roles text[] NOT NULL DEFAULT '{}' CONSTRAINT recensement_reponses_roles_ok CHECK (roles <@ ARRAY['auteur','realisateur','producteur','animateur','technicien','autre']::text[] AND cardinality(roles) BETWEEN 1 AND 6),
  anciennete text CONSTRAINT recensement_reponses_anciennete_ok CHECK (anciennete = ANY (ARRAY['moins_1_an','1_3_ans','3_5_ans','plus_5_ans'])),
  age text CONSTRAINT recensement_reponses_age_ok CHECK (age = ANY (ARRAY['moins_25','25_34','35_44','45_54','55_plus'])),
  genre text CONSTRAINT recensement_reponses_genre_ok CHECK (genre = ANY (ARRAY['femme','homme','non_binaire_autre','sans_reponse'])),
  region text NOT NULL CONSTRAINT recensement_reponses_region_ok CHECK (region = ANY (ARRAY['auvergne-rhone-alpes','bourgogne-franche-comte','bretagne','centre-val-de-loire','corse','grand-est','hauts-de-france','ile-de-france','normandie','nouvelle-aquitaine','occitanie','pays-de-la-loire','provence-alpes-cote-d-azur','guadeloupe','martinique','guyane','la-reunion','mayotte','polynesie-francaise','nouvelle-caledonie','saint-martin','saint-barthelemy','saint-pierre-et-miquelon','wallis-et-futuna','monaco','etranger'])),
  lieu_enregistrement text CONSTRAINT recensement_reponses_lieu_enregistrement_ok CHECK (lieu_enregistrement = ANY (ARRAY['chez_moi','studio_perso','studio_loue','lieu_partage','mobilite'])),
  cadres text[] NOT NULL DEFAULT '{}' CONSTRAINT recensement_reponses_cadres_ok CHECK (cadres <@ ARRAY['autoentrepreneur','societe','association','salarie','intermittent','benevole','autre']::text[] AND cardinality(cadres) BETWEEN 0 AND 7),
  activite_principale text CONSTRAINT recensement_reponses_activite_principale_ok CHECK (activite_principale = ANY (ARRAY['oui','secondaire_remuneree','benevole'])),
  heures_mois text CONSTRAINT recensement_reponses_heures_mois_ok CHECK (heures_mois = ANY (ARRAY['moins_10','10_30','30_60','plus_60'])),
  diffusion text CONSTRAINT recensement_reponses_diffusion_ok CHECK (diffusion = ANY (ARRAY['natif','replay','les_deux'])),
  nb_podcasts text CONSTRAINT recensement_reponses_nb_podcasts_ok CHECK (nb_podcasts = ANY (ARRAY['1','2_3','4_plus'])),
  format text CONSTRAINT recensement_reponses_format_ok CHECK (format = ANY (ARRAY['series','unitaires','les_deux'])),
  genres text[] NOT NULL DEFAULT '{}' CONSTRAINT recensement_reponses_genres_ok CHECK (genres <@ ARRAY['interview','documentaire','fiction','chronique','information','educatif','divertissement','autre']::text[] AND cardinality(genres) BETWEEN 0 AND 8),
  clients text[] NOT NULL DEFAULT '{}' CONSTRAINT recensement_reponses_clients_ok CHECK (clients <@ ARRAY['propre','marque','collectivite','association','media','studio']::text[] AND cardinality(clients) BETWEEN 0 AND 6),
  revenus_sources text[] NOT NULL DEFAULT '{}' CONSTRAINT recensement_reponses_revenus_sources_ok CHECK (revenus_sources <@ ARRAY['droits_auteur','salaire','prime_ecriture','pige','ogc','facture','sponsoring','dons','subventions','aucune']::text[] AND cardinality(revenus_sources) BETWEEN 0 AND 10),
  revenu_montant text CONSTRAINT recensement_reponses_revenu_montant_ok CHECK (revenu_montant = ANY (ARRAY['0','moins_1000','1000_5000','5000_15000','15000_30000','plus_30000','sans_reponse'])),
  revenu_part text CONSTRAINT recensement_reponses_revenu_part_ok CHECK (revenu_part = ANY (ARRAY['0','moins_25','25_50','50_75','plus_75'])),
  ogc text CONSTRAINT recensement_reponses_ogc_ok CHECK (ogc = ANY (ARRAY['oui','non','ne_sait_pas'])),
  aide_publique text CONSTRAINT recensement_reponses_aide_publique_ok CHECK (aide_publique = ANY (ARRAY['jamais','obtenue','refusee','en_cours'])),
  aide_aupres text[] NOT NULL DEFAULT '{}' CONSTRAINT recensement_reponses_aide_aupres_ok CHECK (aide_aupres <@ ARRAY['region','drac','departement','ville','cnc','autre']::text[] AND cardinality(aide_aupres) BETWEEN 0 AND 6),
  besoins text[] NOT NULL DEFAULT '{}' CONSTRAINT recensement_reponses_besoins_ok CHECK (besoins <@ ARRAY['financement','formation','studio','diffusion','juridique','reseau','audience','tarifs']::text[] AND cardinality(besoins) BETWEEN 0 AND 3),
  reseau_membre text CONSTRAINT recensement_reponses_reseau_membre_ok CHECK (reseau_membre = ANY (ARRAY['non','oui'])),
  departement text,
  reseau_nom text CHECK (char_length(reseau_nom) <= 200),
  commentaire text CHECK (char_length(commentaire) <= 1000),
  reseau_relais text NOT NULL DEFAULT 'direct' CHECK (reseau_relais ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  created_at date NOT NULL DEFAULT ((now() AT TIME ZONE 'Europe/Paris')::date),
  CONSTRAINT recensement_reponses_departement_ok CHECK (public.recensement_departement_valide(region, departement))
);
CREATE INDEX recensement_reponses_region_idx ON public.recensement_reponses (region);
GRANT SELECT ON public.recensement_reponses TO authenticated;
GRANT ALL ON public.recensement_reponses TO service_role;
ALTER TABLE public.recensement_reponses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins lisent les réponses du recensement" ON public.recensement_reponses
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 2. Personnes qui choisissent d'être visibles (jamais reliées à une réponse).
CREATE TABLE public.recensement_visibles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL CHECK (char_length(nom) BETWEEN 1 AND 120),
  nom_podcast text NOT NULL CHECK (char_length(nom_podcast) BETWEEN 1 AND 160),
  lien_ecoute text NOT NULL CHECK (char_length(lien_ecoute) <= 500 AND lien_ecoute ~* '^https?://[^[:space:]<>"''`\\]+$'),
  region text NOT NULL CHECK (region = ANY (public.recensement_regions())),
  email text NOT NULL CHECK (char_length(email) <= 255 AND email ~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$'),
  telephone text CHECK (telephone ~ '^[0-9+ ().-]{6,30}$'),
  consentement boolean NOT NULL CHECK (consentement),
  statut text NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente','publie','refuse')),
  orientation text NOT NULL DEFAULT 'aucun' CHECK (orientation IN ('pds','outremer','reseau','aucun')),
  reseau_oriente text NOT NULL DEFAULT '' CHECK (reseau_oriente ~ '^([a-z0-9][a-z0-9-]{0,59})?$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX recensement_visibles_statut_idx ON public.recensement_visibles (statut);
GRANT SELECT ON public.recensement_visibles TO authenticated;
GRANT ALL ON public.recensement_visibles TO service_role;
ALTER TABLE public.recensement_visibles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins lisent les fiches visibles du recensement" ON public.recensement_visibles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 3. Adresses qui veulent recevoir les résultats.
CREATE TABLE public.recensement_emails_resultats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (char_length(email) <= 255 AND email ~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$'),
  consentement boolean NOT NULL CHECK (consentement),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.recensement_emails_resultats TO authenticated;
GRANT ALL ON public.recensement_emails_resultats TO service_role;
ALTER TABLE public.recensement_emails_resultats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins lisent les adresses pour les résultats" ON public.recensement_emails_resultats
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 4. Réseaux de podcasteur·euses.
CREATE TABLE public.recensement_reseaux (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL CHECK (char_length(nom) BETWEEN 1 AND 160),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,59}$' AND slug <> 'direct'),
  regions text[] NOT NULL DEFAULT '{}' CHECK (regions <@ public.recensement_regions()),
  ville text CHECK (char_length(ville) <= 120),
  lien text CHECK (char_length(lien) <= 500 AND lien ~* '^https?://[^[:space:]<>"''`\\]+$'),
  contact_nom text CHECK (char_length(contact_nom) <= 120),
  contact_email text CHECK (char_length(contact_email) <= 255 AND contact_email ~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$'),
  contact_telephone text CHECK (contact_telephone ~ '^[0-9+ ().-]{6,30}$'),
  relation text NOT NULL DEFAULT 'connait' CHECK (relation IN ('anime','connait','admin')),
  role text NOT NULL DEFAULT 'signale' CHECK (role IN ('co_porteur','partenaire','signale')),
  statut text NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente','signale','partenaire','refuse')),
  logo text CHECK (char_length(logo) <= 500),
  charte_acceptee_le timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX recensement_reseaux_statut_idx ON public.recensement_reseaux (statut);
GRANT SELECT ON public.recensement_reseaux TO authenticated;
GRANT ALL ON public.recensement_reseaux TO service_role;
ALTER TABLE public.recensement_reseaux ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins lisent les réseaux du recensement" ON public.recensement_reseaux
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.recensement_reseaux (nom, slug, regions, ville, lien, relation, role, statut) VALUES
  ('Les Podcasteur·euses du Sud', 'pds', ARRAY['provence-alpes-cote-d-azur','corse','monaco'], 'Marseille', 'https://www.les-podcasteur-euses-du-sud.fr', 'admin', 'co_porteur', 'partenaire'),
  ('Les Podcasts des Outre-mer', 'outremer', ARRAY['guadeloupe','martinique','guyane','la-reunion','mayotte','polynesie-francaise','nouvelle-caledonie','saint-martin','saint-barthelemy','saint-pierre-et-miquelon','wallis-et-futuna'], NULL, NULL, 'admin', 'co_porteur', 'partenaire'),
  ('PodOuest', 'podouest', '{}', NULL, NULL, 'admin', 'partenaire', 'partenaire');

-- Table technique : empreintes brouillées (sel + jour + connexion), effacées après 24 h, sans lien avec les réponses.
CREATE TABLE public.recensement_empreintes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  empreinte text NOT NULL CHECK (empreinte ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX recensement_empreintes_idx ON public.recensement_empreintes (empreinte, created_at);
GRANT ALL ON public.recensement_empreintes TO service_role;
ALTER TABLE public.recensement_empreintes ENABLE ROW LEVEL SECURITY;

-- Limite : 5 envois par heure et par empreinte. Vrai si l'envoi peut continuer.
CREATE FUNCTION public.recensement_limite(_empreinte text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.recensement_empreintes WHERE created_at < now() - interval '24 hours';
  IF _empreinte IS NULL OR _empreinte !~ '^[0-9a-f]{64}$' THEN RETURN false; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(_empreinte));
  IF (SELECT count(*) FROM public.recensement_empreintes WHERE empreinte = _empreinte AND created_at > now() - interval '1 hour') >= 5 THEN
    RETURN false;
  END IF;
  INSERT INTO public.recensement_empreintes (empreinte) VALUES (_empreinte);
  RETURN true;
END $$;

CREATE FUNCTION public.recensement_liste(_j jsonb) RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN jsonb_typeof(_j) = 'array'
    THEN coalesce((SELECT array_agg(DISTINCT v) FROM jsonb_array_elements_text(_j) v), '{}'::text[])
    ELSE '{}'::text[] END
$$;

-- Enregistre une réponse anonyme. Les contraintes de la table refusent toute valeur hors liste.
CREATE FUNCTION public.recensement_repondre(_d jsonb, _relais text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  relais text;
  aide text := nullif(_d->>'aide_publique', '');
BEGIN
  IF _d IS NULL OR jsonb_typeof(_d) <> 'object' THEN RAISE EXCEPTION 'Réponse illisible.' USING ERRCODE = 'P0001'; END IF;
  SELECT slug INTO relais FROM public.recensement_reseaux WHERE slug = lower(btrim(coalesce(_relais, ''))) AND statut <> 'refuse';
  INSERT INTO public.recensement_reponses (
    roles, anciennete, age, genre, region, departement, lieu_enregistrement, cadres, activite_principale, heures_mois,
    diffusion, nb_podcasts, format, genres, clients, revenus_sources, revenu_montant, revenu_part, ogc,
    aide_publique, aide_aupres, besoins, reseau_membre, reseau_nom, commentaire, reseau_relais)
  VALUES (
    public.recensement_liste(_d->'roles'), nullif(_d->>'anciennete', ''), nullif(_d->>'age', ''), nullif(_d->>'genre', ''),
    nullif(_d->>'region', ''), nullif(_d->>'departement', ''), nullif(_d->>'lieu_enregistrement', ''),
    public.recensement_liste(_d->'cadres'), nullif(_d->>'activite_principale', ''), nullif(_d->>'heures_mois', ''),
    nullif(_d->>'diffusion', ''), nullif(_d->>'nb_podcasts', ''), nullif(_d->>'format', ''),
    public.recensement_liste(_d->'genres'), public.recensement_liste(_d->'clients'), public.recensement_liste(_d->'revenus_sources'),
    nullif(_d->>'revenu_montant', ''), nullif(_d->>'revenu_part', ''), nullif(_d->>'ogc', ''),
    aide, CASE WHEN aide IS NULL OR aide = 'jamais' THEN '{}'::text[] ELSE public.recensement_liste(_d->'aide_aupres') END,
    public.recensement_liste(_d->'besoins'), nullif(_d->>'reseau_membre', ''),
    CASE WHEN _d->>'reseau_membre' = 'oui' THEN public.recensement_texte(_d->>'reseau_nom', 200) END,
    public.recensement_texte(_d->>'commentaire', 1000), coalesce(relais, 'direct'));
END $$;

-- Enregistre une personne « visible » et renvoie vers quel réseau elle est orientée (informations publiques seulement).
CREATE FUNCTION public.recensement_rendre_visible(_d jsonb) RETURNS jsonb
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
    SELECT slug, nom, lien INTO r FROM public.recensement_reseaux
      WHERE statut = 'partenaire' AND reg = ANY (regions) AND slug NOT IN ('pds', 'outremer') ORDER BY created_at, slug LIMIT 1;
    IF FOUND THEN orient := 'reseau'; r_slug := r.slug; r_nom := r.nom; r_lien := r.lien; END IF;
  END IF;
  INSERT INTO public.recensement_visibles (nom, nom_podcast, lien_ecoute, region, email, telephone, consentement, orientation, reseau_oriente)
  VALUES (public.recensement_texte(_d->>'nom', 120), public.recensement_texte(_d->>'nom_podcast', 160), btrim(_d->>'lien_ecoute'), reg,
    lower(btrim(_d->>'email')), nullif(btrim(coalesce(_d->>'telephone', '')), ''), true, orient, r_slug);
  RETURN jsonb_build_object('orientation', orient, 'reseau_nom', r_nom, 'reseau_lien', r_lien);
END $$;

-- Enregistre une adresse pour l'envoi des résultats (une adresse déjà inscrite ne crée rien et ne signale rien).
CREATE FUNCTION public.recensement_inscrire_resultats(_email text, _consentement boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _consentement IS DISTINCT FROM true THEN RAISE EXCEPTION 'Coche la case d''accord pour recevoir les résultats.' USING ERRCODE = 'P0001'; END IF;
  INSERT INTO public.recensement_emails_resultats (email, consentement) VALUES (lower(btrim(_email)), true) ON CONFLICT (email) DO NOTHING;
END $$;

-- Lectures publiques : uniquement des compteurs et les champs prévus pour l'affichage.
CREATE FUNCTION public.recensement_compteurs() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM public.recensement_reponses),
    'regions', coalesce((SELECT jsonb_object_agg(region, n) FROM (SELECT region, count(*) AS n FROM public.recensement_reponses GROUP BY region) t), '{}'::jsonb))
$$;

CREATE FUNCTION public.recensement_visibles_publics() RETURNS TABLE (nom_podcast text, lien_ecoute text, region text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.nom_podcast, v.lien_ecoute, v.region FROM public.recensement_visibles v WHERE v.statut = 'publie' ORDER BY v.region, lower(v.nom_podcast)
$$;

CREATE FUNCTION public.recensement_reseaux_publics() RETURNS TABLE (nom text, regions text[], ville text, lien text, role text, logo text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT x.nom, x.regions, x.ville, x.lien, x.role, x.logo FROM public.recensement_reseaux x WHERE x.statut IN ('signale', 'partenaire')
  ORDER BY CASE x.role WHEN 'co_porteur' THEN 0 WHEN 'partenaire' THEN 1 ELSE 2 END, lower(x.nom)
$$;

-- Droits d'exécution : l'écriture est réservée à la fonction serveur, la lecture publique aux trois fonctions de compteurs et de listes.
REVOKE ALL ON FUNCTION public.recensement_limite(text), public.recensement_repondre(jsonb, text), public.recensement_rendre_visible(jsonb),
  public.recensement_inscrire_resultats(text, boolean), public.recensement_liste(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recensement_limite(text), public.recensement_repondre(jsonb, text), public.recensement_rendre_visible(jsonb),
  public.recensement_inscrire_resultats(text, boolean), public.recensement_liste(jsonb) TO service_role;
REVOKE ALL ON FUNCTION public.recensement_compteurs(), public.recensement_visibles_publics(), public.recensement_reseaux_publics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recensement_compteurs(), public.recensement_visibles_publics(), public.recensement_reseaux_publics() TO anon, authenticated, service_role;