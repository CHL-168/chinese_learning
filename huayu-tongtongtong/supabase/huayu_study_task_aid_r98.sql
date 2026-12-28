-- R98 optional, exact-base task instruction translations. This only modifies the
-- existing student-visible study-unit projection, with no tables, users, grants,
-- RLS policy, media, answer, exercise, or existing English contract changes.
BEGIN;
CREATE OR REPLACE FUNCTION huayu_launch.study_task_aid_public(base text,raw jsonb,english text)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path='' AS $fn$
DECLARE code text; tr text; values jsonb:='{}'; en text;
BEGIN
 IF coalesce(base,'')='' OR length(base)>1200 OR jsonb_typeof(raw) IS DISTINCT FROM 'object' OR raw->>'base' IS DISTINCT FROM base OR jsonb_typeof(raw->'values') IS DISTINCT FROM 'object' THEN RETURN NULL; END IF;
 en:=lower(btrim(coalesce(raw#>>'{values,en}',english,'')));
 FOREACH code IN ARRAY ARRAY['en','vi','id','ja'] LOOP
  IF jsonb_typeof(raw->'values'->code) IS DISTINCT FROM 'string' THEN CONTINUE; END IF;
  tr:=btrim(raw->'values'->>code);
  IF length(tr) NOT BETWEEN 1 AND 2000 OR tr=base OR tr ~ '[[:cntrl:]<>]' OR tr ~* '^(N/?A|none|null|TODO|TBD|待翻譯|未翻譯)[.!。]?$' THEN CONTINUE; END IF;
  IF code='ja' AND tr !~ '[ぁ-ゖァ-ヺ]' THEN CONTINUE; END IF;
  IF code IN ('en','vi','id') AND (tr !~ '[A-Za-zÀ-ỹ]' OR tr ~ '[ぁ-ゖァ-ヺ가-힣]') THEN CONTINUE; END IF;
  IF code IN ('vi','id') AND lower(tr)=en THEN CONTINUE; END IF;
  values:=values||jsonb_build_object(code,tr);
 END LOOP;
 RETURN CASE WHEN values='{}'::jsonb THEN NULL ELSE jsonb_build_object('base',base,'values',values) END;
END
$fn$;
REVOKE ALL ON FUNCTION huayu_launch.study_task_aid_public(text,jsonb,text) FROM PUBLIC,anon,authenticated,service_role;

-- Apply a guarded, idempotent append to the existing verified function body
-- instead of replacing all its R6/R97 authorization and validation logic.
DO $patch$
DECLARE def text; phase text; key text; anchor text; replacement text;
BEGIN
 def:=pg_get_functiondef('huayu_launch.study_unit_public(jsonb,boolean)'::regprocedure);
 FOREACH phase IN ARRAY ARRAY['learning','practice','production'] LOOP
  key:=CASE WHEN phase='production' THEN 'task' ELSE 'instruction' END;
  anchor:=CASE WHEN phase='production' THEN '''instructionEn'',coalesce(production->>''instructionEn'',''''),' ELSE '''instructionEn'','||phase||'->>''instructionEn'',' END;
  replacement:=anchor||'''instructionAid'',huayu_launch.study_task_aid_public('||phase||'->>'''||key||''','||phase||'->''instructionAid'','||phase||'->>''instructionEn''),';
  IF strpos(def,replacement)>0 THEN CONTINUE; END IF;
  IF strpos(def,anchor)=0 OR length(def)-length(replace(def,anchor,''))<>length(anchor) THEN RAISE EXCEPTION 'Unexpected study_unit_public task field (%); no R98 change applied',phase; END IF;
  def:=replace(def,anchor,replacement);
 END LOOP;
 EXECUTE def;
END
$patch$;
COMMIT;
