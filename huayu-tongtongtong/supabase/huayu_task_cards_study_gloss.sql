-- 華語通通通／chinese-pilot：學生自學四語詞義及簡報共同任務卡。
-- Atomic installation; guarded against replacing unexpected helper versions.
begin;
-- ADDITIVE: requires study snapshot phase 2 (playlist contract).
-- Replaces only the private snapshot/learner reader whitelist, not public APIs or tables.

select pg_catalog.pg_advisory_xact_lock(138131821, 20261216);
do $preflight$
declare oldbody text;
begin
 select p.prosrc into oldbody from pg_catalog.pg_proc p
  where p.oid=pg_catalog.to_regprocedure('huayu_launch.snapshot_reader_data(jsonb)');
 if oldbody is null or position('study_audio_refs' in oldbody)=0
     or (pg_catalog.md5(oldbody) not in ('077434ce569541cb3e595174479bee82','b5a5309d6f133a259f14bacb623bd395')) then
  raise exception 'Current reader helper differs from the verified playlist contract. Do not overwrite.' using errcode='55000';
 end if;
end $preflight$;
create or replace function huayu_launch.snapshot_reader_data(r jsonb)
returns jsonb language plpgsql immutable set search_path='' as $fn$
declare
 l jsonb; res jsonb:='[]'; terms jsonb:='[]'; patterns jsonb:='[]'; voice text; gloss jsonb; meanings jsonb; chosen text;
begin
 if r is null or r='null'::jsonb then return null;end if;
 if jsonb_typeof(r)<>'object' then raise exception '自學教材格式不符。';end if;
 if jsonb_array_length(coalesce(r->'lines','[]'))>120 or jsonb_array_length(coalesce(r->'vocab','[]'))>120
    or jsonb_array_length(coalesce(r->'grammar','[]'))>40 then raise exception '教材超過 120 句、120 詞或 40 個句型。';end if;
 for l in select value from jsonb_array_elements(r->'lines') loop
  if jsonb_typeof(l->'zh') is distinct from 'string' or btrim(l->>'zh')='' or length(l->>'zh')>1000
    or length(l->>'sp')>80 or length(l->>'py')>1200 or length(l->>'tr')>1600
    or exists(select 1 from jsonb_each(l) where key in ('sp','py','tr','voice') and jsonb_typeof(value) not in ('string','null'))
    then raise exception '課文第 % 句文字或格式不符。',jsonb_array_length(res)+1;end if;
  voice:=nullif(l->>'voice','');
  if voice is not null and (length(voice)>470000 or voice !~ '^data:audio/(mpeg|webm|mp4|ogg|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}$') then
    raise exception '課文第 % 句音檔不正確。',jsonb_array_length(res)+1;end if;
  res:=res||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',l->>'py','tr',l->>'tr','voice',voice,'playlist',nullif(huayu_launch.study_audio_refs(l->'playlist'),'[]'::jsonb))));
 end loop;
 for l in select value from jsonb_array_elements(r->'vocab') loop
  if jsonb_typeof(l->'w') is distinct from 'string' or btrim(l->>'w')='' or length(l->>'w')>120
   or length(l->>'py')>240 or length(l->>'tr')>500
   or exists(select 1 from jsonb_each(l) where key in ('py','tr') and jsonb_typeof(value) not in ('string','null'))
   then raise exception '第 % 個詞的內容不正確。',jsonb_array_length(terms)+1;end if;
  -- Only explicit teacher-reviewed glossary values are exposed; draft and unknown keys are dropped.
  gloss:=null;chosen:=coalesce(l#>>'{gloss,context}','');
  if jsonb_typeof(l#>'{gloss,values}')='object' and length(chosen)<=1000
     and (chosen='' or (position((l->>'w') in chosen)>0
       and exists(select 1 from jsonb_array_elements(res) q(v) where q.v->>'zh'=chosen))) then
   select jsonb_object_agg(x.key,to_jsonb(btrim(x.value#>>'{}'))) into meanings
   from jsonb_each(l#>'{gloss,values}') x
   where x.key in ('en','ja','ko','vi') and jsonb_typeof(x.value)='string'
    and length(btrim(x.value#>>'{}')) between 1 and 200
    and (x.value#>>'{}') !~ '[<>[:cntrl:]]'
    and btrim(x.value#>>'{}')<>btrim(l->>'w')
    and case when x.key='ja' then (x.value#>>'{}') ~ '[ぁ-ヺ]'
             when x.key='ko' then (x.value#>>'{}') ~ '[가-힣ᄀ-ᇿㄱ-ㆎ]'
             else (x.value#>>'{}') ~ '[A-Za-zÀ-žẠ-ỹ]' and (x.value#>>'{}') !~ '[一-鿿㐀-䶿ぁ-ヺ가-힣ᄀ-ᇿㄱ-ㆎ]' end;
   if meanings is not null then gloss:=jsonb_build_object('context',chosen,'values',meanings);end if;
  end if;
  terms:=terms||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('w',l->>'w','py',l->>'py','tr',l->>'tr','gloss',gloss)));
 end loop;
 for l in select value from jsonb_array_elements(r->'grammar') loop
  if jsonb_typeof(l)<>'string' or length(l#>>'{}') not between 1 and 1200 then raise exception '句型格式不符。';end if;
  patterns:=patterns||jsonb_build_array(l);
 end loop;
 return jsonb_build_object('lines',res,'vocab',terms,'grammar',patterns);
end $fn$;
revoke all on function huayu_launch.snapshot_reader_data(jsonb) from public,anon,authenticated;

do $g$
declare sig regprocedure:=to_regprocedure('huayu_launch.slide_shared_view(jsonb)'); fingerprint text;
begin
 if sig is null then raise exception 'Slide share view prerequisite is missing'; end if;
 select md5(p.prosrc) into fingerprint from pg_catalog.pg_proc p where p.oid=sig;
 if fingerprint not in ('ffc1b8ba53a62e7939092b2c477f6d2e','08d2157093d97b3bea1f3a98579a3322') then
  raise exception 'Slide share view changed; inspect and reconcile before continuing';
 end if;
end
$g$;
-- Adds only a public whitelist to the existing roster-gated slide sharing RPC.
-- Does not change assignment, expiration, owner/roster checks, analytics or answer handling.
create or replace function huayu_launch.public_task_card(card jsonb) returns jsonb
language sql immutable set search_path='' as $f$
 select case when jsonb_typeof(card)='object' and jsonb_typeof(card->'title')='string'
    and length(btrim(card->>'title')) between 1 and 100 and jsonb_typeof(card->'student')='string'
    and length(btrim(card->>'student')) between 1 and 330 then jsonb_strip_nulls(jsonb_build_object(
  'title',card->>'title', 'student',card->>'student',
  'outcome',case when jsonb_typeof(card->'outcome')='string' then left(card->>'outcome',220) end,
  'extension',case when jsonb_typeof(card->'extension')='string' then left(card->>'extension',240) end,
  'rounds',(select coalesce(jsonb_agg(jsonb_build_object('minutes',(r->>'minutes')::integer,'action',left(r->>'action',260)) order by n),'[]'::jsonb)
      from jsonb_array_elements(case when jsonb_typeof(card->'rounds')='array' then card->'rounds' else '[]'::jsonb end) with ordinality a(r,n)
      where n<=3 and jsonb_typeof(r->'minutes')='number' and (r->>'minutes') ~ '^([1-9]|1[0-5])$' and jsonb_typeof(r->'action')='string'
       and length(btrim(r->>'action'))>0),
  'observation',(select coalesce(jsonb_agg(left(s#>>'{}',120) order by n),'[]'::jsonb)
      from jsonb_array_elements(case when jsonb_typeof(card->'observation')='array' then card->'observation' else '[]'::jsonb end) with ordinality a(s,n)
      where n<=4 and jsonb_typeof(s)='string'),
  'questions',(select coalesce(jsonb_agg(left(s#>>'{}',160) order by n),'[]'::jsonb)
      from jsonb_array_elements(case when jsonb_typeof(card->'questions')='array' then card->'questions' else '[]'::jsonb end) with ordinality a(s,n)
      where n<=4 and jsonb_typeof(s)='string')
  )) else null end
$f$;
revoke all on function huayu_launch.public_task_card(jsonb) from public,anon,authenticated;

create or replace function huayu_launch.slide_shared_view(s jsonb) returns jsonb language sql immutable set search_path=''
as $fn$
 select pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
 'title',s->>'title','studentTitle',s->>'studentTitle','studentTask',s->>'studentTask',
 'image',s->>'image','alt',s->>'alt','voice',s->>'voice','hidePrompts',s->'hidePrompts',
 'lines',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',l->>'py','tr',l->>'tr','voice',l->>'voice') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'lines')='array' then s->'lines' else '[]'::jsonb end) with ordinality t(l,n) where n<=75),
 'vocab',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('w',case when pg_catalog.jsonb_typeof(v)='string' then v#>>'{}' else v->>'w' end,'py',v->>'py','tr',v->>'tr') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'vocab')='array' then s->'vocab' else '[]'::jsonb end) with ordinality t(v,n) where n<=75),
 'taskCard',huayu_launch.public_task_card(s->'taskCard'),
 'questions',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('prompt',q->>'prompt','promptPy',q->>'promptPy','promptTr',q->>'promptTr','promptVoice',q->>'promptVoice') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'questions')='array' then s->'questions' else '[]'::jsonb end) with ordinality t(q,n) where n<=30)
 ));
$fn$;
revoke all on function huayu_launch.slide_shared_view(jsonb) from public,anon,authenticated;

commit;
