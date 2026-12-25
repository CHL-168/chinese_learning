-- Add an independent parallel-scene image to self-study only.
-- Existing author ownership, class-bound grants, exam cursor guards, and
-- immutable approved snapshots remain unchanged. No public bucket or raw IDs
-- are exposed by learner-open; exact anchors make the migration fail closed.
begin;
do $migration$
declare r record; src text; nxt text; sig regprocedure;
begin
 for r in select * from (values
 ('huayu_launch.activity_media_slots(text,jsonb,jsonb,integer)',
  $a$'imageId',q->'imageId','playlistIds'$a$,
  $b$'imageId',q->'imageId','parallelImageId',q->'parallelImageId','cycleVoice',q->'cycleVoice','playlistIds'$b$),
 ('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)',
  $a$coalesce(media->'referencePlaylistIds','[]'::jsonb)||coalesce(media#>'{reader,0,playlistIds}','[]'::jsonb)$a$,
  $b$coalesce(media->'referencePlaylistIds','[]'::jsonb)||coalesce(media#>'{reader,0,playlistIds}','[]'::jsonb)||coalesce((select jsonb_agg(clip) from jsonb_each(case when jsonb_typeof(media->'cycleVoice')='object' then media->'cycleVoice' else '{}'::jsonb end) as c(slot,entry) cross join lateral jsonb_array_elements(case when jsonb_typeof(c.entry->'playlistIds')='array' then c.entry->'playlistIds' else '[]'::jsonb end) as a(clip)),'[]'::jsonb)$b$),
 ('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)',
  $a$jsonb_build_array(media->'imageId',media->'voiceId')$a$,
  $b$jsonb_build_array(media->'imageId',media->'voiceId',media->'parallelImageId')$b$),
 ('huayu_launch.assert_activity_media(uuid,jsonb)',
  $a$if k='exam' then$a$,
  $b$if x?'parallelImageId' and not coalesce(k='study' and x?'imageId' and x->>'parallelImageId' is distinct from x->>'imageId' and huayu_launch.activity_media_owned(p_owner,jsonb_build_array(x->'parallelImageId'),'image',1),false) then
    raise exception 'Parallel study image must be a distinct image owned by this teacher' using errcode='42501';end if;
   if x?'cycleVoice' and not coalesce(k='study' and jsonb_typeof(x->'cycleVoice')='object' and
      (select count(*) from jsonb_object_keys(x->'cycleVoice'))<=10 and not exists(
       select 1 from jsonb_each(x->'cycleVoice') c(slot,entry)
       where c.slot !~ '^(m[0-2]|p[0-1])[qa]$' or length(coalesce(c.entry->>'base','')) not between 1 and 200
       or not huayu_launch.activity_media_owned(p_owner,c.entry->'playlistIds','audio',4)
      ),false) then raise exception 'Study cycle audio references invalid' using errcode='42501';end if;
   if k='exam' then$b$)
 ) as v(signature,old,new) loop
  sig:=to_regprocedure(r.signature);
  if sig is null then raise exception 'Missing function: %',r.signature;end if;
  src:=pg_get_functiondef(sig);
  if strpos(src,r.new)>0 then continue;end if;
  if strpos(src,r.old)=0 or length(src)-length(replace(src,r.old,''))<>length(r.old) then
   raise exception 'Unexpected or ambiguous function definition: %',r.signature;
  end if;
  execute replace(src,r.old,r.new);
 end loop;
 -- Only the student-visible author fields, already provided by study_media.
 -- Never return image IDs or teacher notes in the initial activity manifest.
 sig:='public.huayu_launch_open(text)'::regprocedure;src:=pg_get_functiondef(sig);
 if strpos(src,$a$'hasParallelScene',v?'parallelImageId'$a$)=0 then
  if strpos(src,$a$'example',v->>'example'$a$)=0 or
     length(src)-length(replace(src,$a$'example',v->>'example'$a$,''))<>length($a$'example',v->>'example'$a$) then
    raise exception 'Unexpected learner study manifest; inspect before changing';
  end if;
  nxt:=replace(src,$a$'example',v->>'example'$a$,$b$'example',v->>'example',
    'studyCoverageId',left(v->>'studyCoverageId',100),
    'stimulus',left(v->>'stimulus',2500),
    'material',jsonb_strip_nulls(jsonb_build_object(
      'focus',left(v#>>'{material,focus}',1200),
      'practice',left(v#>>'{material,practice}',1200),
      'transfer',left(v#>>'{material,transfer}',1200))),
    'hasStudyScene',v?'imageId',
    'hasParallelScene',v?'parallelImageId','hasCycleAudio',v?'cycleVoice'$b$);
  execute nxt;
 end if;
end
$migration$;
-- Drafts may remain incomplete. Only newly approved/released unit data with
-- the explicit teaching-quality revision marker must satisfy the full contract.
create or replace function huayu_launch.assert_study_pedagogy_release(doc jsonb)
returns void language plpgsql immutable set search_path='' as $fn$
declare g jsonb; r jsonb; grp jsonb; items jsonb:=doc->'study'; plan jsonb; x text; prefix text; field text; parts text[]; slot text; expected text; i int; offset_at int; n int; questions text[];
begin
 if jsonb_typeof(items) is distinct from 'array' or not exists(select 1 from jsonb_array_elements(items) v where v->'studyPedagogyRequired'='true'::jsonb) then return;end if;
 plan:=items#>'{0,reader,learningPlan}';
 if jsonb_typeof(plan) is distinct from 'array' or jsonb_array_length(plan) not between 1 and 120 then raise exception '新版自學缺少完整學習規劃';end if;
 for g in select value from jsonb_array_elements(plan) loop
  select v into r from jsonb_array_elements(items) v where v->>'studyCoverageId'=g->>'id';
  if not found then raise exception '新版自學尚缺一組對應練習';end if;
  if g->>'kind'='task' and coalesce(g->>'title','') ~ '^原教材(閱讀理解|詞彙練習)' then continue;end if;
  if (g->>'kind' in ('vocabulary','structure','dialogue') or (g->>'kind'='task' and coalesce(g->>'title','') !~ '^原教材(閱讀理解|詞彙練習)') or r->'studySceneRequired'='true'::jsonb)
   and not coalesce(r?'imageId' and r?'parallelImageId' and r->>'imageId' is distinct from r->>'parallelImageId',false)
   then raise exception '新版自學尚缺主要／平行情境圖';end if;
  questions:='{}';
  foreach field in array array['practice','transfer'] loop
   x:=r#>>array['material',field];prefix:=case field when 'practice' then 'm' else 'p' end;
   offset_at:=strpos(coalesce(x,''),case field when 'practice' then '【情境問答】'||chr(10) else '【平行情境】'||chr(10) end);
   if offset_at=0 then raise exception '新版自學尚缺循序情境問答';end if;
   x:=substring(x from offset_at+char_length(case field when 'practice' then '【情境問答】'||chr(10) else '【平行情境】'||chr(10) end));
   parts:=regexp_split_to_array(btrim(x),E'\n');
   if field='transfer' then
    if parts[1] !~ '^情境：.+' then raise exception '新版自學尚缺新的平行情境';end if;
    parts:=parts[2:array_length(parts,1)];
   end if;
   n:=coalesce(array_length(parts,1),0);
   if n%2<>0 or (field='practice' and n not between 4 and 6) or (field='transfer' and n not between 2 and 4) then raise exception '新版自學問答數量不足';end if;
   for i in 1..n loop
    if (i%2=1 and parts[i] !~ '^問：.+') or (i%2=0 and parts[i] !~ '^答：.+') then raise exception '新版自學問答格式不符';end if;
    expected:=btrim(substring(parts[i] from 3));
    if i%2=1 then
     if expected=any(questions) then raise exception '新版自學題目重複';end if;
     questions:=array_append(questions,expected);
    end if;
    slot:=prefix||((i-1)/2)::text||case when i%2=1 then 'q' else 'a' end;
    grp:=r#>array['cycleVoice',slot];
    if grp->>'base' is distinct from expected or jsonb_typeof(grp->'playlistIds') is distinct from 'array' or jsonb_array_length(grp->'playlistIds') not between 1 and 4 then
     raise exception '新版自學有問答語音尚未確認';
    end if;
   end loop;
  end loop;
 end loop;
end
$fn$;
revoke all on function huayu_launch.assert_study_pedagogy_release(jsonb) from public,anon,authenticated;
do $guard$
declare src text; anchor text:=$a$perform huayu_launch.assert_activity_media(new.owner,doc);$a$;
begin
 src:=pg_get_functiondef('huayu_launch.guard_activity_media()'::regprocedure);
 if strpos(src,$a$perform huayu_launch.assert_study_pedagogy_release(doc)$a$)=0 then
  if strpos(src,anchor)=0 or length(src)-length(replace(src,anchor,''))<>length(anchor) then raise exception 'Unexpected snapshot media guard';end if;
  execute replace(src,anchor,anchor||$a$ if tg_table_name='units' then perform huayu_launch.assert_study_pedagogy_release(doc);end if;$a$);
 end if;
end
$guard$;
notify pgrst,'reload schema';
commit;
