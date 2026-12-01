-- L'Onde du Sud : image facultative à côté du texte (bloc « texte »).
-- Champs : image (fichier onde-media envoyé depuis l'éditeur), image_alt (requis à la publication), image_credit, image_position (gauche | droite).
-- La définition en place de onde_bloc_propre est complétée sur sa branche « texte » ; les autres blocs ne changent pas.
DO $mig$
DECLARE
  def text := pg_get_functiondef('public.onde_bloc_propre(jsonb,boolean,integer)'::regprocedure);
  avant text := E'      ''texte'', public.onde_texte_riche(b->>''texte'', 5000, ''Texte du '' || lab, publier)\n    );\n\n  ELSIF t = ''images'' THEN';
  apres text := E'      ''texte'', public.onde_texte_riche(b->>''texte'', 5000, ''Texte du '' || lab, publier)\n    );\n'
    || E'    -- Image facultative à côté du texte : fichier envoyé depuis l''éditeur, texte alternatif requis à la publication\n'
    || E'    img := public.onde_fichier(b->>''image'', ''Image du '' || lab, false);\n'
    || E'    IF img IS NOT NULL THEN\n'
    || E'      IF img !~ ''[.](jpg|png|webp)$'' THEN RAISE EXCEPTION ''L''''image du % doit être une photo (JPG, PNG ou WebP).'', lab USING ERRCODE = ''P0001''; END IF;\n'
    || E'      m := nullif(btrim(coalesce(b->>''image_position'', '''')), '''');\n'
    || E'      IF m IS NOT NULL AND m NOT IN (''gauche'', ''droite'') THEN RAISE EXCEPTION ''La position de l''''image du % est inconnue.'', lab USING ERRCODE = ''P0001''; END IF;\n'
    || E'      out := out || jsonb_build_object(\n'
    || E'        ''image'', img,\n'
    || E'        ''image_alt'', public.onde_txt(b->>''image_alt'', 250, ''Texte alternatif de l''''image du '' || lab, publier),\n'
    || E'        ''image_credit'', public.onde_txt(b->>''image_credit'', 200, ''Crédit de l''''image du '' || lab, false),\n'
    || E'        ''image_position'', coalesce(m, ''droite'')\n'
    || E'      );\n'
    || E'    END IF;\n\n  ELSIF t = ''images'' THEN';
BEGIN
  IF position('image_position' in def) > 0 THEN RETURN; END IF;
  IF position(avant in def) = 0 OR position(E'  m text;\n' in def) = 0 THEN
    RAISE EXCEPTION 'onde_bloc_propre : définition inattendue, migration interrompue.';
  END IF;
  def := replace(def, avant, apres);
  def := replace(def, E'  m text;\n', E'  m text;\n  img text;\n');
  EXECUTE def;
END $mig$;