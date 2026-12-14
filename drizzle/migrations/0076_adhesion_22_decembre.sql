-- À partir du 22 décembre (heure de Paris), un paiement compte pour l'année suivante.
-- Aucune adhésion existante n'est recalculée ; droits d'exécution inchangés (CREATE OR REPLACE les conserve).
CREATE OR REPLACE FUNCTION public.adhesion_echeance()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE base_annee int; deja int; d timestamp;
BEGIN
  IF NEW.formule IS NULL OR NEW.formule NOT IN ('personne', 'studio') THEN
    NEW.formule := CASE WHEN coalesce(NEW.type_adhesion, '') ~* '(morale|studio|agence)' THEN 'studio' ELSE 'personne' END;
  END IF;
  IF NEW.statut IS DISTINCT FROM 'active' THEN RETURN NEW; END IF;
  -- Année saisie à la main par un·e admin : on la garde
  IF TG_OP = 'UPDATE' AND OLD.statut = 'active' AND NEW.annee IS DISTINCT FROM OLD.annee AND NEW.annee IS NOT NULL THEN
    NEW.date_echeance := make_timestamptz(NEW.annee + 1, 1, 1, 0, 0, 0, 'Europe/Paris');
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' OR OLD.statut IS DISTINCT FROM 'active' OR NEW.annee IS NULL THEN
    -- Paiement validé plus tard par un·e admin : c'est la date du paiement qui compte, pas celle de la validation
    d := coalesce(NEW.date_adhesion, now()) AT TIME ZONE 'Europe/Paris';
    -- Année du paiement ; à partir du 22 décembre, l'année suivante (règle qui revient chaque année)
    base_annee := extract(year FROM d)::int
      + CASE WHEN extract(month FROM d) = 12 AND extract(day FROM d) >= 22 THEN 1 ELSE 0 END;
    -- Année déjà couverte égale ou supérieure : on ajoute une année, pour ne jamais en perdre
    SELECT max(a.annee) INTO deja FROM public.adhesions a
      WHERE a.id <> NEW.id AND a.statut = 'active' AND NEW.email IS NOT NULL
        AND lower(a.email) = lower(NEW.email) AND a.annee >= base_annee;
    NEW.annee := CASE WHEN deja IS NULL THEN base_annee ELSE deja + 1 END;
  END IF;
  NEW.date_echeance := make_timestamptz(NEW.annee + 1, 1, 1, 0, 0, 0, 'Europe/Paris');
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.mon_adhesion()
 RETURNS TABLE(date_adhesion timestamp with time zone, type_adhesion text, statut text, montant numeric, formule text, annee integer, etat text, annee_renouvellement integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH moi AS (SELECT lower(coalesce(auth.jwt() ->> 'email', '')) AS e),
  j AS (SELECT now() AT TIME ZONE 'Europe/Paris' AS d),
  t AS (
    SELECT extract(year FROM j.d)::int AS y, extract(month FROM j.d)::int AS m,
      -- Année de base d'un paiement fait aujourd'hui : l'année suivante à partir du 22 décembre
      extract(year FROM j.d)::int + CASE WHEN extract(month FROM j.d) = 12 AND extract(day FROM j.d) >= 22 THEN 1 ELSE 0 END AS yp
    FROM j
  ),
  mes AS (
    SELECT a.* FROM public.adhesions a, moi
    WHERE moi.e <> '' AND a.statut IN ('active', 'a_verifier', 'expired')
      AND (lower(a.email) = moi.e OR a.id IN (SELECT r.adhesion_id FROM public.adhesion_rattachements r WHERE r.email_membre = moi.e))
  ),
  couv AS (SELECT max(annee) AS a FROM mes WHERE statut = 'active' AND annee >= 2026),
  dern AS (
    SELECT * FROM mes
    ORDER BY (statut = 'active') DESC, annee DESC NULLS LAST, (statut = 'a_verifier') DESC, date_adhesion DESC NULLS LAST
    LIMIT 1
  )
  SELECT d.date_adhesion, d.type_adhesion, d.statut, d.montant, d.formule, (SELECT a FROM couv),
    CASE
      WHEN (SELECT a FROM couv) >= (SELECT y FROM t) THEN 'a_jour'
      WHEN EXISTS (SELECT 1 FROM mes WHERE statut = 'a_verifier') THEN 'verification'
      WHEN (SELECT m FROM t) = 1 AND (SELECT a FROM couv) = (SELECT y FROM t) - 1 THEN 'tolerance'
      ELSE 'terminee'
    END,
    -- Année que couvrirait un paiement fait aujourd'hui
    CASE WHEN (SELECT a FROM couv) >= (SELECT yp FROM t) THEN (SELECT a FROM couv) + 1 ELSE (SELECT yp FROM t) END
  FROM dern d
$function$;