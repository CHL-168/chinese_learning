-- Additive readiness gate after huayu_slide_keyword_gloss.sql and huayu_anonymous_slide_poll.sql.
-- Keeps incomplete image-dependent activities out of student payloads and anonymous voting.
begin;
create or replace function huayu_launch.slide_scene_missing(s jsonb)
returns boolean language sql immutable set search_path='' as $fn$
 select coalesce(s->'sceneRequired'='true'::jsonb,false)
  and not (coalesce(length(s->>'image'),0) between 25 and 549999
           and coalesce(s->>'image','') ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$');
$fn$;
revoke all on function huayu_launch.slide_scene_missing(jsonb) from public,anon,authenticated;

create or replace function huayu_launch.slide_shared_view(s jsonb) returns jsonb language sql immutable set search_path=''
as $fn$
 select case when huayu_launch.slide_scene_missing(s) then pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
 'title',s->>'title','studentTitle',s->>'studentTitle','sceneRequired',true
 )) else pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
 'title',s->>'title','studentTitle',s->>'studentTitle','studentTask',s->>'studentTask',
 'sceneRequired',case when pg_catalog.jsonb_typeof(s->'sceneRequired')='boolean' then s->'sceneRequired' end,'image',s->>'image','alt',s->>'alt','voice',s->>'voice','hidePrompts',s->'hidePrompts',
 'lines',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',l->>'py','tr',l->>'tr','voice',l->>'voice') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'lines')='array' then s->'lines' else '[]'::jsonb end) with ordinality t(l,n) where n<=75),
 'vocab',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('w',case when pg_catalog.jsonb_typeof(v)='string' then v#>>'{}' else v->>'w' end,'py',v->>'py','tr',v->>'tr') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'vocab')='array' then s->'vocab' else '[]'::jsonb end) with ordinality t(v,n) where n<=75),
 'taskCard',huayu_launch.public_task_card(s->'taskCard'),
 'slideKeywordGloss',huayu_launch.public_slide_keyword_gloss(s),
 'questions',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('prompt',q->>'prompt','promptPy',q->>'promptPy','promptTr',q->>'promptTr','promptVoice',q->>'promptVoice') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'questions')='array' then s->'questions' else '[]'::jsonb end) with ordinality t(q,n) where n<=30)
 )) end;
$fn$;
revoke all on function huayu_launch.slide_shared_view(jsonb) from public,anon,authenticated;

create or replace function public.huayu_launch_anonymous_poll_teacher(
 p_action text,p_unit uuid default null,p_class uuid default null,p_slide integer default null,p_question integer default null,p_poll uuid default null
) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare me uuid:=auth.uid(); s huayu_launch.anonymous_slide_polls; q jsonb; class_name text; raw text; labels jsonb; n bigint; bins bigint[];
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
  raise exception 'Teacher only' using errcode='42501';
 end if;
 if p_action='open' then
  if p_slide is null or p_slide not between 0 and 149 or p_question is null or p_question not between 0 and 29 then
   raise exception 'Unknown question' using errcode='22023';
  end if;
  select u.data->'slides'->p_slide->'questions'->p_question,c.label into q,class_name
  from huayu_launch.units u join huayu_launch.history_classes c on c.id=p_class and c.owner=me
  where u.id=p_unit and u.owner=me and not huayu_launch.slide_scene_missing(u.data->'slides'->p_slide);
  labels:=huayu_launch.live_choice_labels(q);
  if labels is null or length(btrim(coalesce(q->>'prompt',''))) not between 1 and 500 then
   raise exception 'An approved multiple-choice question is required' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text,112));
  if (select count(*) from huayu_launch.anonymous_slide_polls where owner=me and started>now()-interval '1 day')>=60 then
   raise exception 'Poll limit for today' using errcode='54000';
  end if;
  delete from huayu_launch.anonymous_slide_polls where owner=me and expires<now()-interval '24 hours';
  update huayu_launch.anonymous_slide_polls set ended=now()
   where owner=me and class=p_class and ended is null and expires>now();
  raw:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
  insert into huayu_launch.anonymous_slide_polls(owner,unit,class,slide,question,token_hash,prompt,choices)
   values(me,p_unit,p_class,p_slide,p_question,sha256(convert_to(raw,'UTF8')),btrim(q->>'prompt'),labels) returning * into s;
  return jsonb_build_object('ok',true,'id',s.id,'token',raw,'expires',s.expires,'class_label',class_name);
 end if;
 if p_action is null or p_action not in ('counts','close') then
  raise exception 'Unknown action' using errcode='22023';
 end if;
 if p_action='close' then
  update huayu_launch.anonymous_slide_polls set ended=coalesce(ended,now())
   where id=p_poll and owner=me returning * into s;
 else
  select * into s from huayu_launch.anonymous_slide_polls where id=p_poll and owner=me;
 end if;
 if s.id is null then raise exception 'Poll unavailable' using errcode='42501'; end if;
 select count(*),array[count(*) filter(where choice=1),count(*) filter(where choice=2),count(*) filter(where choice=3),count(*) filter(where choice=4)]
 into n,bins from huayu_launch.anonymous_slide_votes where poll=s.id;
 return jsonb_build_object('ok',true,'open',s.ended is null and s.expires>now(),
  'sent',case when n>=5 then n end,
  'choices',case when n>=5 then (
   select jsonb_agg(jsonb_build_object('label',v,'count',bins[i::int]) order by i)
   from jsonb_array_elements_text(s.choices) with ordinality t(v,i)) end);
end
$fn$;


-- The latest editor only shares partially illustrated decks if this rule is installed.
create or replace function public.huayu_launch_slide_scene_readiness()
returns jsonb language sql stable security invoker set search_path='' as $fn$
 select pg_catalog.jsonb_build_object('partialSceneSharing',true);
$fn$;
revoke all on function public.huayu_launch_slide_scene_readiness() from public,anon,authenticated;
grant execute on function public.huayu_launch_slide_scene_readiness() to authenticated;
notify pgrst, 'reload schema';

commit;
