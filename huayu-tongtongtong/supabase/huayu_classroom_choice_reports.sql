begin;
-- Accept only the verified production baseline, or this exact migration on rerun.
do $guard$
declare signature regprocedure:=to_regprocedure('public.huayu_launch_classroom_question(text,uuid,uuid,uuid,text,integer,integer,text)'); fingerprint text;
begin
 if signature is null then raise exception 'Classroom RPC prerequisite is missing';end if;
 fingerprint:=md5(pg_get_functiondef(signature));
 if fingerprint not in ('20ecf87c820ec0f4317f30e4f05666c9','7082608a3054fcf555117f738dcbf103') then
  raise exception 'Classroom RPC changed; inspect and reconcile before continuing';
 end if;
end
$guard$;
-- Independent links and anonymous-to-teacher formative responses. No changes to existing activity modes or links.
create table if not exists huayu_launch.class_question_shares(
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references auth.users(id) on delete cascade,
 class uuid not null references huayu_launch.history_classes(id) on delete cascade,
 unit uuid not null references huayu_launch.units(id) on delete cascade,
 token_hash bytea not null unique check(octet_length(token_hash)=32),
 created timestamptz not null default now(),
 expires timestamptz not null,
 closed boolean not null default false,
 open_slide integer, open_question integer,
 check ((open_slide is null)=(open_question is null))
);
create index if not exists class_question_shares_owner on huayu_launch.class_question_shares(owner,created desc);
create table if not exists huayu_launch.slide_class_answers(
 share_id uuid not null references huayu_launch.class_question_shares(id) on delete cascade,
 learner uuid not null references huayu_launch.learners(id) on delete cascade,
 slide integer not null check(slide between 0 and 149),
 question integer not null check(question between 0 and 29),
 answer text not null check(length(answer) between 1 and 250),
 at timestamptz not null default now(),
 primary key(share_id,learner,slide,question)
);
alter table huayu_launch.class_question_shares enable row level security;
alter table huayu_launch.slide_class_answers enable row level security;
revoke all on huayu_launch.class_question_shares,huayu_launch.slide_class_answers from public,anon,authenticated;

-- Nested allowlists are intentional. Never return teacher notes, source, goals, draft or quiz answers.
create or replace function huayu_launch.slide_shared_view(s jsonb) returns jsonb language sql immutable set search_path=''
as $fn$
 select pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
 'title',s->>'title','studentTitle',s->>'studentTitle','studentTask',s->>'studentTask',
 'image',s->>'image','alt',s->>'alt','voice',s->>'voice','hidePrompts',s->'hidePrompts',
 'lines',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',l->>'py','tr',l->>'tr','voice',l->>'voice') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'lines')='array' then s->'lines' else '[]'::jsonb end) with ordinality t(l,n) where n<=75),
 'vocab',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('w',case when pg_catalog.jsonb_typeof(v)='string' then v#>>'{}' else v->>'w' end,'py',v->>'py','tr',v->>'tr') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'vocab')='array' then s->'vocab' else '[]'::jsonb end) with ordinality t(v,n) where n<=75),
 'questions',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('prompt',q->>'prompt','promptPy',q->>'promptPy','promptTr',q->>'promptTr','promptVoice',q->>'promptVoice') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'questions')='array' then s->'questions' else '[]'::jsonb end) with ordinality t(q,n) where n<=30)
 ));
$fn$;
revoke all on function huayu_launch.slide_shared_view(jsonb) from public,anon,authenticated;

create table if not exists huayu_launch.class_question_choice_reports(
 share_id uuid not null references huayu_launch.class_question_shares(id) on delete cascade,
 slide integer not null, question integer not null, report jsonb not null,
 primary key(share_id,slide,question)
);
alter table huayu_launch.class_question_choice_reports enable row level security;
revoke all on huayu_launch.class_question_choice_reports from public,anon,authenticated;
-- Closed classroom choice policy: explicitly authored 4 distinct labels.
-- Open responses remain unchanged and are not sent to projection.
create or replace function huayu_launch.live_choice_labels(q jsonb)
returns jsonb language plpgsql immutable set search_path='' as $$
declare r jsonb; total integer; distinct_total integer;
begin
 if jsonb_typeof(q->'liveChoices') is distinct from 'array' then return null;end if;
 if jsonb_array_length(q->'liveChoices')<>4 then return null;end if;
 select jsonb_agg(btrim(x#>>'{}') order by i),count(*),count(distinct lower(regexp_replace(btrim(x#>>'{}'),'[[:space:]]+',' ','g')))
 into r,total,distinct_total from jsonb_array_elements(q->'liveChoices') with ordinality t(x,i)
 where jsonb_typeof(x)='string' and length(btrim(x#>>'{}')) between 1 and 100;
 if total=4 and distinct_total=4 then return r;end if;
 return null;
end $$;
revoke all on function huayu_launch.live_choice_labels(jsonb) from public,anon,authenticated;
create or replace function public.huayu_launch_classroom_question(
 p_action text,p_unit uuid default null,p_class uuid default null,p_share uuid default null,p_token text default null,p_slide integer default null,p_question integer default null,p_answer text default null
) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare me uuid:=auth.uid(); teacher boolean; raw text; sh huayu_launch.class_question_shares; bank jsonb; name text; n integer; outcome jsonb; q jsonb; active_q jsonb; total bigint; eligible bigint; reply_text text; my_answer text; labels jsonb; bins bigint[]; opened boolean; finishing boolean:=false;
begin
 if me is null then raise exception 'Authentication required' using errcode='42501';end if;
 teacher:=coalesce(huayu_suite.is_teacher(me),false);
 if p_action in ('issue','list','close','open_question','close_question','counts','projection_counts') then
  if not teacher then raise exception 'Teacher only' using errcode='42501';end if;
  if p_action in ('issue','list') then
   select u.data->'slides',u.title into bank,name from huayu_launch.units u where u.id=p_unit and u.owner=me;
   if not found or jsonb_typeof(bank) is distinct from 'array' or jsonb_array_length(bank) not between 1 and 150 then raise exception 'Approved lesson not available' using errcode='42501';end if;
   if p_action='list' then
    return jsonb_build_object('ok',true,'shares',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created desc),'[]'::jsonb) from (select z.id,c.label class_label,z.created,z.expires,z.closed,z.open_slide,z.open_question from huayu_launch.class_question_shares z join huayu_launch.history_classes c on c.id=z.class and c.owner=me where z.unit=p_unit and z.owner=me order by z.created desc limit 20) x));
   end if;
   if not exists(select 1 from huayu_launch.history_classes c join huayu_launch.seat_roster r on r.class=c.id join huayu_launch.learners l on l.id=r.student and l.owner=c.owner and l.enabled where c.id=p_class and c.owner=me) then raise exception 'Class needs at least one enabled roster learner' using errcode='42501';end if;
   perform pg_advisory_xact_lock(hashtextextended(me::text,107));
   if (select count(*) from huayu_launch.class_question_shares z where z.owner=me and z.created>now()-interval '1 day')>=30 then raise exception 'Share limit for today' using errcode='54000';end if;
   raw:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
   insert into huayu_launch.class_question_shares(owner,unit,class,token_hash,expires) values(me,p_unit,p_class,sha256(convert_to(raw,'UTF8')),now()+interval '6 hours') returning * into sh;
   return jsonb_build_object('ok',true,'id',sh.id,'token',raw,'expires',sh.expires);
  end if;
  select z.* into sh from huayu_launch.class_question_shares z join huayu_launch.history_classes c on c.id=z.class and c.owner=me where z.id=p_share and z.owner=me for update of z;
  if not found then raise exception 'Classroom share unavailable' using errcode='42501';end if;
  if p_action='close' then
   update huayu_launch.class_question_shares z set closed=true,open_slide=null,open_question=null where z.id=sh.id and z.owner=me;
   return jsonb_build_object('ok',true);
  end if;
  if p_action='close_question' then
   if p_slide is not null and (sh.open_slide is distinct from p_slide or sh.open_question is distinct from p_question) then
    raise exception 'Question changed' using errcode='55000';
   end if;
   update huayu_launch.class_question_shares z set open_slide=null,open_question=null where z.id=sh.id and z.owner=me;
   if sh.open_slide is null or sh.open_question is null then return jsonb_build_object('ok',true);end if;
   p_slide:=sh.open_slide;p_question:=sh.open_question;finishing:=true;
  end if;
  select u.data->'slides' into bank from huayu_launch.units u where u.id=sh.unit and u.owner=me;
  if p_slide is null or p_slide<0 or p_slide>=jsonb_array_length(bank) or p_question is null or p_question not between 0 and 29 then raise exception 'Unknown question' using errcode='22023';end if;
  q:=bank->p_slide->'questions'->p_question;
  if length(trim(coalesce(q->>'prompt','')))<1 then raise exception 'Unknown question' using errcode='22023';end if;
  if p_action='open_question' then
   if exists(select 1 from huayu_launch.class_question_choice_reports c where c.share_id=sh.id and c.slide=p_slide and c.question=p_question) then
    raise exception 'This question is finalized in this session' using errcode='55000';
   end if;
   if sh.closed or sh.expires<=now() then raise exception 'Classroom share unavailable' using errcode='42501';end if;
   update huayu_launch.class_question_shares z set open_slide=p_slide,open_question=p_question where z.id=sh.id and z.owner=me;
   return jsonb_build_object('ok',true,'slide',p_slide,'question',p_question);
  end if;
  select count(*) into eligible from huayu_launch.seat_roster r join huayu_launch.learners l on l.id=r.student and l.owner=me and l.enabled where r.class=sh.class;
  if p_action='projection_counts' or finishing then
   labels:=huayu_launch.live_choice_labels(q);
   if finishing and labels is null then return jsonb_build_object('ok',true);end if;
   select c.report into outcome from huayu_launch.class_question_choice_reports c where c.share_id=sh.id and c.slide=p_slide and c.question=p_question;
   if found then return outcome;end if;
   opened:=not finishing and sh.open_slide is not distinct from p_slide and sh.open_question is not distinct from p_question and not sh.closed and sh.expires>now();
   select count(*),array[count(*) filter(where r.answer='choice:1'),count(*) filter(where r.answer='choice:2'),
    count(*) filter(where r.answer='choice:3'),count(*) filter(where r.answer='choice:4')]
   into total,bins
   from huayu_launch.slide_class_answers r join huayu_launch.seat_roster rr on rr.class=sh.class and rr.student=r.learner
   join huayu_launch.learners l on l.id=r.learner and l.owner=me and l.enabled
   where r.share_id=sh.id and r.slide=p_slide and r.question=p_question;
   -- Structured distribution is frozen once, at teacher close. Do not
   -- publish a changing histogram or any distribution below 5 participants.
   outcome:=jsonb_build_object('ok',true,'open',opened,'sent',case when total>=5 then total end,
    'eligible',case when total>=5 then eligible end,'choice_mode',labels is not null,
    'choices',case when labels is not null and finishing and total>=5
      and bins[1]+bins[2]+bins[3]+bins[4]=total
      then (select jsonb_agg(jsonb_build_object('label',v,'count',bins[i::int]) order by i)
            from jsonb_array_elements_text(labels) with ordinality x(v,i)) end);
   if finishing then
    insert into huayu_launch.class_question_choice_reports values(sh.id,p_slide,p_question,outcome);
   end if;
   return outcome;
  end if;
  with valid as (
   select r.answer from huayu_launch.slide_class_answers r join huayu_launch.seat_roster rr on rr.class=sh.class and rr.student=r.learner
   join huayu_launch.learners l on l.id=r.learner and l.owner=me and l.enabled
   where r.share_id=sh.id and r.slide=p_slide and r.question=p_question
  ), freq as (
   select lower(regexp_replace(answer,'[[:space:]]+',' ','g')) a,count(*) num
   from valid group by 1 having count(*)>=2 order by num desc,a limit 8
  )
  select (select count(*) from valid),coalesce((select jsonb_agg(jsonb_build_object('text',a,'count',num) order by num desc,a) from freq),'[]'::jsonb) into total,outcome;
  return jsonb_build_object('ok',true,'sent',total,'eligible',eligible,'groups',outcome,'open',sh.open_slide=p_slide and sh.open_question=p_question and not sh.closed and sh.expires>now());
 end if;
 if teacher or p_action is null or p_action not in ('read','state','answer') or p_token is null or p_token !~ '^[a-f0-9]{64}$' then raise exception 'Classroom share unavailable' using errcode='42501';end if;
 select z.* into sh from huayu_launch.class_question_shares z
 join huayu_launch.history_classes c on c.id=z.class and c.owner=z.owner
 join huayu_launch.seat_roster rr on rr.class=c.id and rr.student=me
 join huayu_launch.learners l on l.id=me and l.owner=z.owner and l.enabled
 where z.token_hash=sha256(convert_to(p_token,'UTF8')) and not z.closed and z.expires>now() and huayu_suite.is_teacher(z.owner) for share of z;
 if not found then raise exception 'Classroom share unavailable' using errcode='42501';end if;
 select u.data->'slides',u.title into bank,name from huayu_launch.units u where u.id=sh.unit and u.owner=sh.owner;
 if jsonb_typeof(bank) is distinct from 'array' then raise exception 'Lesson unavailable' using errcode='42501';end if;
 n:=jsonb_array_length(bank);
 if sh.open_slide is not null then
  q:=bank->sh.open_slide->'questions'->sh.open_question;
  select a.answer into my_answer from huayu_launch.slide_class_answers a where a.share_id=sh.id and a.learner=me and a.slide=sh.open_slide and a.question=sh.open_question;
  active_q:=jsonb_build_object('slide',sh.open_slide,'question',sh.open_question,'prompt',q->>'prompt','own_answer',my_answer,'choices',huayu_launch.live_choice_labels(q));
 end if;
 if p_action='read' then
  select coalesce(jsonb_agg(huayu_launch.slide_shared_view(v) order by i),'[]'::jsonb) into outcome from jsonb_array_elements(bank) with ordinality t(v,i) where i<=150;
  return jsonb_build_object('ok',true,'title',name,'slides',outcome,'current',active_q);
 end if;
 if p_action='state' then return jsonb_build_object('ok',true,'current',active_q);end if;
 reply_text:=trim(coalesce(p_answer,''));
 if sh.open_slide is null or p_slide is distinct from sh.open_slide or p_question is distinct from sh.open_question then raise exception 'Question is not open' using errcode='55000';end if;
 q:=bank->sh.open_slide->'questions'->sh.open_question;
 if huayu_launch.live_choice_labels(q) is not null and reply_text !~ '^choice:[1-4]$'
 then
  raise exception 'Select a valid option' using errcode='22023';
 end if;
 if length(reply_text) not between 1 and 250 then raise exception 'Answer length out of range' using errcode='22023';end if;
 insert into huayu_launch.slide_class_answers(share_id,learner,slide,question,answer) values(sh.id,me,p_slide,p_question,reply_text)
 on conflict(share_id,learner,slide,question) do update set answer=excluded.answer,at=now() where huayu_launch.slide_class_answers.answer is distinct from excluded.answer;
 return jsonb_build_object('ok',true,'slide',p_slide,'question',p_question,'answer',reply_text);
end $fn$;
revoke all on function public.huayu_launch_classroom_question(text,uuid,uuid,uuid,text,integer,integer,text) from public,anon,authenticated;
grant execute on function public.huayu_launch_classroom_question(text,uuid,uuid,uuid,text,integer,integer,text) to authenticated;
commit;
