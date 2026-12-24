-- Additive release-scoped self-study navigation and practice evidence.
-- Apply after independent snapshot, class history and fixed roster schema.
-- Existing attempts, grades, recordings and approved snapshots are untouched.
begin;
create table if not exists huayu_launch.study_learning_routes (
 link uuid not null references huayu_launch.links(id) on delete cascade,
 unit uuid not null references huayu_launch.units(id) on delete cascade,
 student uuid not null references huayu_launch.learners(id) on delete cascade,
 rev integer not null check(rev>0),
 route jsonb not null,
 updated_at timestamptz not null default now(),
 primary key(link,unit,student)
);
create table if not exists huayu_launch.study_learning_events (
 link uuid not null references huayu_launch.links(id) on delete cascade,
 unit uuid not null references huayu_launch.units(id) on delete cascade,
 student uuid not null references huayu_launch.learners(id) on delete cascade,
 event uuid not null,
 mode text not null check(mode in ('card','matching','cloze','structure')),
 target integer not null check(target between 0 and 119),
 line integer not null check(line between -1 and 119),
 term text not null check(length(term) between 1 and 1200),
 evidence text,
 outcome text not null check(outcome in ('familiar','unfamiliar','correct','wrong')),
 created_at timestamptz not null default clock_timestamp(),
 primary key(link,unit,student,event)
);
alter table huayu_launch.study_learning_routes enable row level security;
alter table huayu_launch.study_learning_events enable row level security;
revoke all on huayu_launch.study_learning_routes,huayu_launch.study_learning_events from public,anon,authenticated;
create index if not exists study_learning_event_summary_idx on huayu_launch.study_learning_events(link,unit,student,mode,target,line,created_at desc);

-- Count real explicit practice interactions; card self-reports are not right/wrong.
create or replace function huayu_launch.study_learning_summary(p_link uuid,p_unit uuid,p_student uuid)
returns table(mode text,target integer,line integer,term text,evidence text,attempted integer,wrong integer,latest text)
language sql stable set search_path='' as $f$
 select e.mode,e.target,e.line,max(e.term),max(e.evidence),
   count(*) filter(where e.outcome in ('correct','wrong'))::int,
   count(*) filter(where e.outcome='wrong')::int,
   (array_agg(e.outcome order by e.created_at desc,e.event desc))[1]
 from huayu_launch.study_learning_events e
 where e.link=p_link and e.unit=p_unit and e.student=p_student
 group by e.mode,e.target,e.line
$f$;
revoke all on function huayu_launch.study_learning_summary(uuid,uuid,uuid) from public,anon,authenticated;

create or replace function public.huayu_launch_study_learning(p_action text,p_token text,p_payload jsonb default null,p_rev integer default null,p_release uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare me uuid:=auth.uid(); l huayu_launch.links; fresh huayu_launch.links; rd jsonb; st huayu_launch.study_learning_routes;
 event_id uuid; m text; idx integer; ln integer; answer text; term_text text; src text; expected text;
 wordrow jsonb; chunks text[]; chunk text; offset_pos integer; found_pos integer; item jsonb; key text; val jsonb;
 prior huayu_launch.study_learning_events; outcome text;
begin
 if me is null or p_action is null or p_action not in ('state','route','event') then raise exception 'Invalid study action' using errcode='42501'; end if;
 l:=huayu_launch.entry(p_token,me);
 if l.id is null or l.kind is distinct from 'study' or not exists(
   select 1 from huayu_launch.learners s where s.id=me and s.owner=l.owner and s.enabled
 ) then raise exception 'Study not available' using errcode='42501';end if;
 -- Do not attach navigation or scores to mutable old versions.
 select u.data#>'{study,0,reader}' into rd from huayu_launch.units u
 join huayu_launch.lesson_snapshots a on a.unit=u.id and a.owner=u.owner and a.kind='study'
 where u.id=l.unit and u.owner=l.owner;
 if jsonb_typeof(rd) is distinct from 'object' then raise exception 'Approved reader not available' using errcode='55000';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(l.id::text||me::text,97));
 -- Recheck active seat and access after serialization.
 fresh:=huayu_launch.entry(p_token,me);
 if fresh.id is distinct from l.id or fresh.unit is distinct from l.unit then raise exception 'Study not available' using errcode='42501'; end if;
 if p_action<>'state' and p_release is distinct from l.unit then raise exception 'Study release changed' using errcode='PT409';end if;
 select * into st from huayu_launch.study_learning_routes r where r.link=l.id and r.unit=l.unit and r.student=me;
 if p_action='route' then
  if p_rev is distinct from coalesce(st.rev,0) then raise exception 'Learning position changed' using errcode='PT409';end if;
  if jsonb_typeof(p_payload) is distinct from 'object' or octet_length(p_payload::text)>40000 then raise exception 'Invalid learning position' using errcode='22023';end if;
  -- No arbitrary free text/identifiers; bookmark fields are untrusted self-reports.
  for key,val in select e.key,e.value from jsonb_each(p_payload) e loop
   if key='sectionId' and (val='null'::jsonb or val in ('"vocabulary"','"structure"','"dialogue"','"text"','"task"')) then null;
   elsif key='blockIndex' and jsonb_typeof(val)='number' and val::text~'^(0|[1-9][0-9]{0,2})$' and (val::text)::int<=119 then null;
   elsif key='showHome' and jsonb_typeof(val)='boolean' then null;
   elsif key='routeMinutes' and val in ('0','5','10','15') then null;
   elsif key in ('seen','checked','completed') and jsonb_typeof(val)='array' and jsonb_array_length(val)<=450 then
    if exists(select 1 from jsonb_array_elements(val) j where jsonb_typeof(j)<>'string' or j#>>'{}'!~'^(vocabulary|structure|dialogue|text|task)/(0|[1-9][0-9]{0,2})$') then raise exception 'Invalid learning segment' using errcode='22023';end if;
   elsif key='route' and jsonb_typeof(val)='array' and jsonb_array_length(val)<=15 then
    for item in select value from jsonb_array_elements(val) loop
     if jsonb_typeof(item)<>'object' or item-'sectionId'-'blockIndex'<>'{}'::jsonb or coalesce(item->>'sectionId','') not in ('vocabulary','structure','dialogue','text','task') or jsonb_typeof(item->'blockIndex') is distinct from 'number' or coalesce(item->>'blockIndex','')!~'^(0|[1-9][0-9]{0,2})$' then raise exception 'Invalid suggested segment' using errcode='22023';end if;
    end loop;
   else raise exception 'Invalid learning position field' using errcode='22023';end if;
  end loop;
  insert into huayu_launch.study_learning_routes as r(link,unit,student,rev,route) values(l.id,l.unit,me,coalesce(st.rev,0)+1,p_payload)
    on conflict(link,unit,student) do update set rev=excluded.rev,route=excluded.route,updated_at=now() returning r.* into st;
 elsif p_action='event' then
  if jsonb_typeof(p_payload) is distinct from 'object' or p_payload- 'id'-'mode'-'target'-'line'-'response'<>'{}'::jsonb or length(p_payload::text)>2000
   or coalesce(p_payload->>'id','')!~'^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
   or jsonb_typeof(p_payload->'target') is distinct from 'number' or coalesce(p_payload->>'target','')!~'^(0|[1-9][0-9]{0,2})$'
   or jsonb_typeof(p_payload->'line') is distinct from 'number' or coalesce(p_payload->>'line','')!~'^(-1|0|[1-9][0-9]{0,2})$'
   or jsonb_typeof(p_payload->'response') is distinct from 'string' or length(btrim(p_payload->>'response')) not between 1 and 120
   then raise exception 'Invalid practice event' using errcode='22023';end if;
  event_id:=(p_payload->>'id')::uuid;m:=p_payload->>'mode';idx:=(p_payload->>'target')::int;ln:=(p_payload->>'line')::int;
  answer:=p_payload->>'response';
  if m is null or m not in ('card','matching','cloze','structure') or idx not between 0 and 119 or ln not between -1 and 119 then raise exception 'Invalid practice target' using errcode='22023';end if;
  if m='structure' then term_text:=rd->'grammar'->>idx;
  else wordrow:=rd->'vocab'->idx;term_text:=wordrow->>'w';end if;
  if length(coalesce(term_text,'')) not between 1 and 1200 then raise exception 'Unknown practice target' using errcode='22023';end if;
  if m in ('card','matching') then
   if ln<>-1 then raise exception 'Unexpected practice evidence' using errcode='22023';end if;
   src:=wordrow->>'tr';
   if m='card' then
    if answer not in ('familiar','unfamiliar') then raise exception 'Invalid self-report' using errcode='22023';end if;
    outcome:=answer;
   else
    if length(coalesce(btrim(src),''))=0 or answer!~'^(0|[1-9][0-9]{0,2})$' or length(coalesce(btrim(rd->'vocab'->(answer::int)->>'tr'),''))=0
     or (select count(*) from jsonb_array_elements(rd->'vocab') q where lower(btrim(q->>'tr'))=lower(btrim(src)))<>1
     or (select count(*) from jsonb_array_elements(rd->'vocab') q where lower(btrim(q->>'tr'))=lower(btrim(rd->'vocab'->(answer::int)->>'tr')))<>1
     then raise exception 'Ambiguous matching choice' using errcode='22023';end if;
    outcome:=case when answer::int=idx then 'correct' else 'wrong' end;
   end if;
  else
   if ln<0 then raise exception 'Missing source line' using errcode='22023';end if;
   src:=rd->'lines'->ln->>'zh';
   if length(coalesce(src,''))=0 then raise exception 'Unknown source line' using errcode='22023';end if;
   if m='cloze' then
    expected:=term_text;
    if src=expected or position(expected in src)=0 then raise exception 'Word absent from source' using errcode='22023';end if;
   else
    if ln=0 or coalesce(rd->'lines'->ln->>'sp','')='' or coalesce(rd->'lines'->(ln-1)->>'sp','')='' or rd->'lines'->ln->>'sp'=rd->'lines'->(ln-1)->>'sp' then raise exception 'Not a dialogue turn' using errcode='22023';end if;
    -- Only verified multi-part patterns whose literal parts occur in order.
    select array_agg(c order by n) into chunks from (select regexp_replace(normalize(x,NFKC),'[[:space:]]','','g') c,n from regexp_split_to_table(term_text,'[…\.⋯～~]+') with ordinality t(x,n)) d where c~'^[一-龯]+$';
    if coalesce(array_length(chunks,1),0)<2 then raise exception 'Pattern not literal' using errcode='22023';end if;
    offset_pos:=1;
    foreach chunk in array chunks loop
     found_pos:=position(chunk in substring(src from offset_pos));
     if found_pos=0 then raise exception 'Pattern absent from source' using errcode='22023';end if;
     offset_pos:=offset_pos+found_pos-1+length(chunk);expected:=chunk;
    end loop;
   end if;
   outcome:=case when regexp_replace(normalize(answer,NFKC),'[[:space:]]','','g')=regexp_replace(normalize(expected,NFKC),'[[:space:]]','','g') then 'correct' else 'wrong' end;
  end if;
  select * into prior from huayu_launch.study_learning_events z where z.link=l.id and z.unit=l.unit and z.student=me and z.event=event_id;
  if found then
   if prior.mode<>m or prior.target<>idx or prior.line<>ln or prior.outcome<>outcome then raise exception 'Practice event changed' using errcode='PT409';end if;
  else
   if (select count(*) from huayu_launch.study_learning_events z where z.link=l.id and z.unit=l.unit and z.student=me)>=2000 then raise exception 'Practice history limit' using errcode='54000';end if;
   insert into huayu_launch.study_learning_events(link,unit,student,event,mode,target,line,term,evidence,outcome)
    values(l.id,l.unit,me,event_id,m,idx,ln,term_text,src,outcome);
  end if;
 end if;
 return jsonb_build_object('ok',true,'unit',l.unit,'event',event_id,'rev',coalesce(st.rev,0),'route',st.route,
  'results',(select coalesce(jsonb_agg(to_jsonb(j)),'[]'::jsonb) from huayu_launch.study_learning_summary(l.id,l.unit,me) j));
end $f$;
revoke all on function public.huayu_launch_study_learning(text,text,jsonb,integer,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_study_learning(text,text,jsonb,integer,uuid) to authenticated;

create or replace function public.huayu_launch_study_learning_history(p_class uuid,p_link uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $f$
declare me uuid:=auth.uid(); l huayu_launch.links; out_rows jsonb; seats jsonb; route_counts jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) or not exists(
  select 1 from huayu_launch.history_classes c where c.id=p_class and c.owner=me
 ) then raise exception 'Class unavailable' using errcode='42501';end if;
 select z.* into l from huayu_launch.links z
 join huayu_launch.history_link_classes h on h.link=z.id and h.class=p_class
 join huayu_launch.units u on u.id=z.unit and u.owner=me
 where z.id=p_link and z.owner=me and z.kind='study';
 if l.id is null then raise exception 'Study unavailable' using errcode='42501';end if;
 with roster as (
  select r.seat::text seat,s.id from huayu_launch.seat_roster r join huayu_launch.learners s on s.id=r.student and s.owner=me and s.enabled where r.class=p_class
 )
 select (select coalesce(jsonb_agg(r.seat order by r.seat::int),'[]'::jsonb) from roster r),
  (select coalesce(jsonb_agg(to_jsonb(v)||jsonb_build_object('seat',r.seat)),'[]'::jsonb) from roster r cross join lateral huayu_launch.study_learning_summary(l.id,l.unit,r.id) v)
  ,(select coalesce(jsonb_agg(jsonb_build_object('seat',r.seat,'completed',jsonb_array_length(coalesce(q.route->'completed','[]'::jsonb)))),'[]'::jsonb) from roster r join huayu_launch.study_learning_routes q on q.link=l.id and q.unit=l.unit and q.student=r.id)
 into seats,out_rows,route_counts;
 return jsonb_build_object('ok',true,'unit',l.unit,'seats',seats,'rows',out_rows,'routes',route_counts);
end $f$;
revoke all on function public.huayu_launch_study_learning_history(uuid,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_study_learning_history(uuid,uuid) to authenticated;
commit;
notify pgrst,'reload schema';
