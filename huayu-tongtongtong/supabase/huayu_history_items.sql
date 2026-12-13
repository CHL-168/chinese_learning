begin;
-- Exact choices are collected only by the optional new transactional progress entry.
-- Historical scores/details do not establish which answer a learner chose.
create table if not exists huayu_launch.item_choices (
 work_id uuid not null references huayu_launch.work(id) on delete cascade,
 idx integer not null check(idx between 0 and 149),
 choice integer not null check(choice between 0 and 4),
 primary key(work_id,idx)
);
alter table huayu_launch.item_choices enable row level security;
revoke all on huayu_launch.item_choices from public,anon,authenticated;

create or replace function public.huayu_launch_progress_with_choices(
 p_token text,p_step integer,p_done boolean,p_answers jsonb default null,p_voice jsonb default null
)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 me uuid:=auth.uid(); li huayu_launch.links; was huayu_launch.work; bank jsonb; outcome jsonb;
begin
 if me is null then raise exception 'Authentication required' using errcode='42501'; end if;
 -- Keep original semantics and authorizations for progress and study, never record choices there.
 if p_done is distinct from true or jsonb_typeof(p_answers) is distinct from 'object' then
  return public.huayu_launch_progress(p_token,p_step,p_done,p_answers,p_voice);
 end if;
 li:=huayu_launch.entry(p_token,me);
 if li.id is null or li.kind<>'exam' then
  return public.huayu_launch_progress(p_token,p_step,p_done,p_answers,p_voice);
 end if;
 -- An existing in-progress work row is required for additive analytics capture.
 -- Lock its current state before grading and never backfill closed legacy work.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text,83));
 select z.* into was from huayu_launch.work z where z.link=li.id and z.student=me for update;
 if was.id is not null and was.done is distinct from true then
  select u.data->'exam' into bank from huayu_launch.units u where u.id=li.unit and u.owner=li.owner;
 end if;
 outcome:=public.huayu_launch_progress(p_token,p_step,p_done,p_answers,p_voice);
 if was.id is not null and was.done is distinct from true and outcome->>'ok'='true'
  and jsonb_typeof(bank)='array'
  and exists(select 1 from huayu_launch.work z where z.id=was.id and z.done)
 then
  insert into huayu_launch.item_choices(work_id,idx,choice)
   select was.id,t.n::int-1,(p_answers->>((t.n-1)::text))::int
   from jsonb_array_elements(bank) with ordinality t(q,n)
   where t.n<=150 and t.q->>'type' in ('reading','listening')
   and case when jsonb_typeof(t.q->'options')='array' and (p_answers->>((t.n-1)::text)) ~ '^[0-4]$'
     then (p_answers->>((t.n-1)::text))::int<jsonb_array_length(t.q->'options') else false end
   on conflict(work_id,idx) do nothing;
 end if;
 return outcome;
end $fn$;
revoke all on function public.huayu_launch_progress_with_choices(text,integer,boolean,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_progress_with_choices(text,integer,boolean,jsonb,jsonb) to authenticated;

create or replace function public.huayu_launch_history_items(p_unit uuid,p_works uuid[])
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 me uuid:=auth.uid(); model jsonb; bank jsonb; goals jsonb; result jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
  raise exception 'Teacher access required' using errcode='42501';end if;
 if p_works is null or cardinality(p_works)>201 then
  raise exception 'Too many work records' using errcode='22023';end if;
 select u.data into model from huayu_launch.units u where u.id=p_unit and u.owner=me;
 if model is null then raise exception 'Unit not available' using errcode='42501';end if;
 bank:=case when jsonb_typeof(model->'exam')='array' then model->'exam' else '[]'::jsonb end;
 goals:=case when jsonb_typeof(model->'goals')='array' then model->'goals' else '[]'::jsonb end;
 with attempts as materialized (
  select w.id,w.student,w.voice
  from huayu_launch.work w
  join huayu_launch.links l on l.id=w.link and l.owner=me and l.kind='exam' and l.unit=p_unit
  join huayu_launch.learners p on p.id=w.student and p.owner=me
  where w.id=any(p_works) and w.done
 ), items as materialized (
  select t.n::int-1 idx,t.q->>'type' skill,left(t.q->>'prompt',300) prompt,
    case when jsonb_typeof(t.q->'goalIndex')='number' and (t.q->>'goalIndex') ~ '^[0-9]{1,3}$'
     then case when (t.q->>'goalIndex')::int<jsonb_array_length(goals) and jsonb_typeof(goals->((t.q->>'goalIndex')::int))='string'
      and jsonb_typeof(t.q->'goalRef')='string' and t.q->>'goalRef'=goals->>((t.q->>'goalIndex')::int)
      then (t.q->>'goalIndex')::int end end goal_idx,
    case when jsonb_typeof(t.q->'options')='array' then t.q->'options' else '[]'::jsonb end options,
    case when jsonb_typeof(t.q->'answer')='number' and (t.q->>'answer') ~ '^[0-4]$'
     then (t.q->>'answer')::int end correct_idx
  from jsonb_array_elements(bank) with ordinality t(q,n)
  where t.n<=150 and t.q->>'type' in ('reading','listening','speaking')
 ), choices as materialized (
  select i.idx,w.student,c.choice
  from items i join huayu_launch.item_choices c on c.idx=i.idx
  join attempts w on w.id=c.work_id
  where i.skill in ('reading','listening') and i.correct_idx<jsonb_array_length(i.options) and c.choice<jsonb_array_length(i.options)
 ), each_choice as (
  select c.idx,count(*) attempts,count(distinct c.student) participants,count(*) filter (where c.choice=i.correct_idx) correct
   from choices c join items i on i.idx=c.idx group by c.idx
 ), oral as (
  select i.idx,count(*) attempts,count(distinct w.student) participants,
      count(*) filter (where r.published_at is null) pending,
      count(*) filter (where r.published_at is not null) published,
      count(*) filter (where r.published_at is not null and r.published_score between 0 and 3) scored,
      sum(r.published_score) filter (where r.published_at is not null and r.published_score between 0 and 3) score_sum
  from items i cross join attempts w left join huayu_launch.item_reviews r on r.work_id=w.id and r.item_idx=i.idx
  where i.skill='speaking' and huayu_launch.audio(w.voice->>(i.idx::text))
  group by i.idx
 )
 select jsonb_build_object('ok',true,
  'submitted_attempts',(select count(*) from attempts),'submitted_participants',(select count(distinct student) from attempts),
  'items',coalesce(jsonb_agg(jsonb_build_object(
   'index',i.idx,'type',i.skill,'prompt',i.prompt,'goal_index',i.goal_idx,'goal',case when i.goal_idx is not null then left(goals->>i.goal_idx,300) end,
   'attempted',coalesce(s.attempts,o.attempts,0),'participants',coalesce(s.participants,o.participants,0),
   'correct',s.correct,'oral_pending',o.pending,'oral_published',o.published,'oral_scored',o.scored,'oral_score_sum',o.score_sum,
   'distractors',case when s.participants>=5 then
    (select coalesce(jsonb_agg(jsonb_build_object('label',left(i.options->>d.choice,140),'n',d.n) order by d.n desc,d.choice),'[]'::jsonb)
     from (select c.choice,count(*) n from choices c where c.idx=i.idx and c.choice<>i.correct_idx group by c.choice) d)
    end
  ) order by i.idx),'[]'::jsonb)) into result
 from items i left join each_choice s on s.idx=i.idx left join oral o on o.idx=i.idx;
 return result;
end $fn$;
revoke all on function public.huayu_launch_history_items(uuid,uuid[]) from public,anon,authenticated;
grant execute on function public.huayu_launch_history_items(uuid,uuid[]) to authenticated;
commit;
