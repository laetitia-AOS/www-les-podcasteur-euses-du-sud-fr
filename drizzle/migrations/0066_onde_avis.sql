-- L'Onde du Sud : avis anonyme en fin de numéro (« Ce numéro t'a plu ? » oui / bof).
-- Aucune donnée personnelle : ni adresse e-mail, ni identifiant de destinataire, ni adresse réseau.
CREATE TABLE public.onde_avis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_id uuid NOT NULL REFERENCES public.onde_numeros(id) ON DELETE CASCADE,
  valeur text NOT NULL CHECK (valeur IN ('oui', 'bof')),
  cree_le timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.onde_avis FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.onde_avis TO service_role;
ALTER TABLE public.onde_avis ENABLE ROW LEVEL SECURITY;
-- Aucune règle d'accès : ni lecture ni écriture directe ; tout passe par les deux fonctions ci-dessous.
CREATE INDEX onde_avis_numero_idx ON public.onde_avis (numero_id, cree_le DESC);
CREATE INDEX onde_avis_cree_le_idx ON public.onde_avis (cree_le DESC);

-- Un vote : numéro publié seulement, valeur « oui » ou « bof », 60 votes par minute au plus sur tout le site.
CREATE OR REPLACE FUNCTION public.onde_avis_voter(_numero uuid, _valeur text)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE s text;
BEGIN
  IF _numero IS NULL OR _valeur IS NULL OR _valeur NOT IN ('oui', 'bof') THEN
    RETURN jsonb_build_object('statut', 'refuse');
  END IF;
  SELECT n.slug INTO s FROM public.onde_numeros n WHERE n.id = _numero AND n.statut = 'publie';
  IF s IS NULL THEN
    RETURN jsonb_build_object('statut', 'refuse');
  END IF;
  IF (SELECT count(*) FROM public.onde_avis a WHERE a.cree_le > now() - interval '1 minute') >= 60 THEN
    RETURN jsonb_build_object('statut', 'trop', 'slug', s);
  END IF;
  INSERT INTO public.onde_avis (numero_id, valeur) VALUES (_numero, _valeur);
  RETURN jsonb_build_object('statut', 'ok', 'slug', s);
END $$;
REVOKE ALL ON FUNCTION public.onde_avis_voter(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.onde_avis_voter(uuid, text) TO anon, authenticated, service_role;

-- Bilan d'un numéro : équipe de L'Onde seulement (admin ou éditeur·ice).
CREATE OR REPLACE FUNCTION public.onde_avis_bilan(_numero uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.peut_editer_onde() THEN
    RAISE EXCEPTION 'Réservé à l''équipe de L''Onde.' USING ERRCODE = '42501';
  END IF;
  RETURN (SELECT jsonb_build_object(
    'oui', count(*) FILTER (WHERE a.valeur = 'oui'),
    'bof', count(*) FILTER (WHERE a.valeur = 'bof'))
    FROM public.onde_avis a WHERE a.numero_id = _numero);
END $$;
REVOKE ALL ON FUNCTION public.onde_avis_bilan(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.onde_avis_bilan(uuid) TO authenticated, service_role;