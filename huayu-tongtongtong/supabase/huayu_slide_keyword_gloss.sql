-- Extends only the existing authenticated classroom read projection.
-- Requires the task-card and study glossary migration, leaves existing versions unchanged.
begin;
select pg_catalog.pg_advisory_xact_lock(138131821, 20261216);
do $guard$
declare body text;
begin
 select p.prosrc into body from pg_catalog.pg_proc p where p.oid=pg_catalog.to_regprocedure('huayu_launch.slide_shared_view(jsonb)');
 if body is null or pg_catalog.md5(body) not in ('08d2157093d97b3bea1f3a98579a3322','563cc8699de16c379e0adefaa154d85d') then
  raise exception 'Classroom read projection differs from the verified task-card release; do not overwrite.' using errcode='55000';
 end if;
end $guard$;
create or replace function huayu_launch.public_slide_keyword_gloss(s jsonb)
returns jsonb language sql immutable set search_path=''
as $f$
 with vocab as (
  select case when jsonb_typeof(v)='string' then v#>>'{}' else v->>'w' end w
  from jsonb_array_elements(case when jsonb_typeof(s->'vocab')='array' then s->'vocab' else '[]'::jsonb end)
   with ordinality r(v,n) where n<=75
 ), slines as (
  select n-1 i,l->>'zh' zh from jsonb_array_elements(case when jsonb_typeof(s->'lines')='array' then s->'lines' else '[]'::jsonb end)
   with ordinality r(l,n) where n<=75
 ), candidates as (
  select n, g->>'w' w, g->'card'='true'::jsonb and exists(select 1 from vocab where vocab.w=g->>'w') card,
         (select coalesce(jsonb_agg(slines.i order by slines.i),'[]'::jsonb) from slines
          where (case when jsonb_typeof(g->'at')='array' then g->'at' else '[]'::jsonb end) @> jsonb_build_array(slines.i)
            and strpos(slines.zh,g->>'w')>0) at,
         (select jsonb_object_agg(x.key,to_jsonb(btrim(x.value#>>'{}'))) from jsonb_each(case when jsonb_typeof(g->'values')='object' then g->'values' else '{}'::jsonb end) x
          where x.key in ('en','ja','ko','vi') and jsonb_typeof(x.value)='string'
            and length(btrim(x.value#>>'{}')) between 1 and 200 and (x.value#>>'{}') !~ '[<>[:cntrl:]]' and btrim(x.value#>>'{}')<>g->>'w'
            and case when x.key='ja' then (x.value#>>'{}') ~ '[ぁ-ヺ]'
                     when x.key='ko' then (x.value#>>'{}') ~ '[가-힣ᄀ-ᇿㄱ-ㆎ]'
                     else (x.value#>>'{}') ~ '[A-Za-zÀ-žẠ-ỹ]' and (x.value#>>'{}') !~ '[一-鿿㐀-䶿ぁ-ヺ가-힣ᄀ-ᇿㄱ-ㆎ]' end) meanings
  from jsonb_array_elements(case when jsonb_typeof(s->'slideKeywordGloss')='array' then s->'slideKeywordGloss' else '[]'::jsonb end)
   with ordinality t(g,n) where n<=60 and jsonb_typeof(g->'w')='string' and length(btrim(g->>'w')) between 1 and 90
 )
 select jsonb_agg(jsonb_build_object('w',w,'at',at,'card',coalesce(card,false),'values',meanings) order by n)
  from candidates where meanings is not null and (card or jsonb_array_length(at)>0)
$f$;
revoke all on function huayu_launch.public_slide_keyword_gloss(jsonb) from public,anon,authenticated;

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
 'slideKeywordGloss',huayu_launch.public_slide_keyword_gloss(s),
 'questions',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('prompt',q->>'prompt','promptPy',q->>'promptPy','promptTr',q->>'promptTr','promptVoice',q->>'promptVoice') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'questions')='array' then s->'questions' else '[]'::jsonb end) with ordinality t(q,n) where n<=30)
 ));
$fn$;
revoke all on function huayu_launch.slide_shared_view(jsonb) from public,anon,authenticated;

commit;
