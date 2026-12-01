-- Tests du gabarit : toutes les écritures du numéro fictif sont annulées par l'exception finale.
-- Exécuter avec l'outil de base de données privilégié ; notice attendue ONDE_GABARIT_OK.
DO $$
DECLARE
 nid uuid; b jsonb; r jsonb; ok boolean;
 p text := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 reseau jsonb;
 img text := 'https://abcd.supabase.co/functions/v1/onde-media/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/photo.jpg';
 txt jsonb := jsonb_build_object('type','texte','rubrique','Portrait','texte','Bonjour');
BEGIN
 reseau := jsonb_build_object('id','reseau','type','podcasts_reseau','rubrique','Réseau','titre','Le <b>réseau</b>',
  'podcasts',jsonb_build_array(jsonb_build_object('podcast_id',upper(p),'texte','Une <b>voix</b>','lien','https://exemple.invalid/replay','nom','champ inconnu'),jsonb_build_object('podcast_id',p)));
 INSERT INTO public.onde_numeros(numero,mois,titre,chapeau,blocs,statut)
 VALUES(9002,'2030-02-01','Essai fictif','',jsonb_build_array(reseau),'brouillon') RETURNING id INTO nid;
 SELECT blocs->0 INTO r FROM public.onde_numeros WHERE id=nid;
 IF jsonb_array_length(r->'podcasts')<>1 OR r->'podcasts'->0->>'podcast_id'<>p OR r->'podcasts'->0->>'texte'<>'Une voix'
 OR r->'podcasts'->0 ? 'nom' OR r->>'titre'<>'Le réseau' THEN RAISE EXCEPTION 'ECHEC nettoyage réseau'; END IF;
 FOREACH b IN ARRAY ARRAY[
  jsonb_build_array(jsonb_build_object('podcast_id','invalide')),
  jsonb_build_array(jsonb_build_object('podcast_id',p,'texte',repeat('a',201))),
  jsonb_build_array(jsonb_build_object('podcast_id',p,'lien','http://exemple.invalid')),
  jsonb_build_array(jsonb_build_object('podcast_id',p,'lien','javascript:alert(1)')),
  jsonb_build_array(jsonb_build_object('podcast_id',p,'lien','/agenda')),
  jsonb_build_array(jsonb_build_object('podcast_id',p,'lien','https://exemple.invalid/a b')),
  to_jsonb('pas une liste'::text),
  (SELECT jsonb_agg(jsonb_build_object('podcast_id',gen_random_uuid())) FROM generate_series(1,7))
 ] LOOP
  ok:=false;
  BEGIN UPDATE public.onde_numeros SET blocs=jsonb_build_array(reseau||jsonb_build_object('podcasts',b)) WHERE id=nid;
  EXCEPTION WHEN SQLSTATE 'P0001' THEN ok:=true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC liste réseau acceptée'; END IF;
 END LOOP;
 FOREACH b IN ARRAY ARRAY[
  reseau||jsonb_build_object('titre',repeat('a',121)),
  jsonb_build_object('type','images','legende',repeat('a',201),'images','[]'::jsonb),
  jsonb_build_object('type','evenements','titre',repeat('a',121),'evenements','[]'::jsonb),
  jsonb_build_object('type','evenements','texte',repeat('a',5001),'evenements','[]'::jsonb)
 ] LOOP
  ok:=false;
  BEGIN UPDATE public.onde_numeros SET blocs=jsonb_build_array(b) WHERE id=nid;
  EXCEPTION WHEN SQLSTATE 'P0001' THEN ok:=true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC longueur acceptée'; END IF;
 END LOOP;
 r:=public.onde_bloc_propre(jsonb_build_object('type','images','legende','Photos : <b>Camille</b>','images','[]'::jsonb),false,1);
 IF r->>'legende'<>'Photos : Camille' THEN RAISE EXCEPTION 'ECHEC légende'; END IF;
 r:=public.onde_bloc_propre(jsonb_build_object('type','images','legende',repeat('a',200),'images','[]'::jsonb),false,1);
 IF length(r->>'legende')<>200 THEN RAISE EXCEPTION 'ECHEC légende 200'; END IF;
 r:=public.onde_bloc_propre(jsonb_build_object('type','evenements','titre','Deux <b>villes</b>','texte','Une **intro** et un [lien](javascript:alert(1)).','evenements','[]'::jsonb),false,1);
 IF r->>'titre'<>'Deux villes' OR r->>'texte' LIKE '%javascript:%' THEN RAISE EXCEPTION 'ECHEC intro'; END IF;
 r:=public.onde_bloc_propre(jsonb_build_object('type','evenements','evenements','[]'::jsonb),false,1);
 IF r ? 'titre' OR r ? 'texte' THEN RAISE EXCEPTION 'ECHEC champs facultatifs'; END IF;
 ok:=false;
 BEGIN PERFORM public.onde_bloc_propre(reseau||jsonb_build_object('podcasts','[]'::jsonb),true,1);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN ok:=true; END;
 IF NOT ok THEN RAISE EXCEPTION 'ECHEC publication sans podcast'; END IF;
 -- Image à côté du texte : fichier de l'éditeur seulement, alt requis à la publication, position gauche ou droite
 r:=public.onde_bloc_propre(txt||jsonb_build_object('image',img,'image_alt','Une <b>salle</b>','image_credit','Photo : Alex','image_position','gauche'),true,1);
 IF r->>'image'<>img OR r->>'image_alt'<>'Une salle' OR r->>'image_credit'<>'Photo : Alex' OR r->>'image_position'<>'gauche' THEN RAISE EXCEPTION 'ECHEC image du texte'; END IF;
 r:=public.onde_bloc_propre(txt||jsonb_build_object('image',img),false,1);
 IF r->>'image'<>img OR r->>'image_position'<>'droite' THEN RAISE EXCEPTION 'ECHEC brouillon sans alt ou position par défaut'; END IF;
 r:=public.onde_bloc_propre(txt||jsonb_build_object('image_alt','Sans image','image_position','gauche'),true,1);
 IF r ? 'image' OR r ? 'image_alt' OR r ? 'image_position' THEN RAISE EXCEPTION 'ECHEC champs image sans image'; END IF;
 FOREACH b IN ARRAY ARRAY[
  jsonb_build_object('image','https://ailleurs.invalid/photo.jpg'),
  jsonb_build_object('image','https://abcd.supabase.co/storage/v1/object/public/podcast-thumbnails/photo.jpg'),
  jsonb_build_object('image','http://abcd.supabase.co/functions/v1/onde-media/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/photo.jpg'),
  jsonb_build_object('image',replace(img,'.jpg','.mp3')),
  jsonb_build_object('image',img,'image_position','centre'),
  jsonb_build_object('image',img,'image_alt',repeat('a',251)),
  jsonb_build_object('image',img,'image_credit',repeat('a',201))
 ] LOOP
  ok:=false;
  BEGIN PERFORM public.onde_bloc_propre(txt||b,false,1);
  EXCEPTION WHEN SQLSTATE 'P0001' THEN ok:=true; END;
  IF NOT ok THEN RAISE EXCEPTION 'ECHEC image du texte acceptée : %', b; END IF;
 END LOOP;
 ok:=false;
 BEGIN PERFORM public.onde_bloc_propre(txt||jsonb_build_object('image',img),true,1);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN ok:=true; END;
 IF NOT ok THEN RAISE EXCEPTION 'ECHEC publication sans texte alternatif'; END IF;
 IF has_table_privilege('anon','public.onde_numeros','INSERT') OR has_table_privilege('anon','public.onde_numeros','UPDATE')
 OR EXISTS(SELECT 1 FROM pg_policies WHERE tablename='onde_numeros' AND cmd IN ('INSERT','UPDATE','ALL') AND coalesce(with_check,qual) NOT ILIKE '%peut_editer_onde()%') THEN RAISE EXCEPTION 'ECHEC droits'; END IF;
 RAISE EXCEPTION 'ONDE_GABARIT_OK';
EXCEPTION WHEN OTHERS THEN
 IF SQLERRM='ONDE_GABARIT_OK' THEN RAISE NOTICE 'ONDE_GABARIT_OK'; ELSE RAISE; END IF;
END $$;
