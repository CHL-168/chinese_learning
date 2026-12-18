begin;
-- Temporary, anonymous slide polls. Independent of student authentication, work and grade records.
create table if not exists huayu_launch.anonymous_slide_polls(
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references auth.users(id) on delete cascade,
 unit uuid not null references huayu_launch.units(id) on delete cascade,
 class uuid not null references huayu_launch.history_classes(id) on delete cascade,
 slide integer not null check(slide between 0 and 149),
 question integer not null check(question between 0 and 29),
 token_hash bytea not null unique check(octet_length(token_hash)=32),
 prompt text not null, choices jsonb not null,
 started timestamptz not null default now(),
 expires timestamptz not null default(now()+interval '90 minutes'),
 ended timestamptz
);
create index if not exists anonymous_slide_polls_teacher on huayu_launch.anonymous_slide_polls(owner,started);
create table if not exists huayu_launch.anonymous_slide_votes(
 poll uuid not null references huayu_launch.anonymous_slide_polls(id) on delete cascade,
 voter_hash bytea not null check(octet_length(voter_hash)=32),
 choice integer not null check(choice between 1 and 4),
 primary key(poll,voter_hash)
);
alter table huayu_launch.anonymous_slide_polls enable row level security;
alter table huayu_launch.anonymous_slide_votes enable row level security;
revoke all on huayu_launch.anonymous_slide_polls,huayu_launch.anonymous_slide_votes from public,anon,authenticated;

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
  where u.id=p_unit and u.owner=me;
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

create or replace function public.huayu_launch_anonymous_poll_guest(
 p_action text,p_token text,p_voter text default null,p_choice integer default null
) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare s huayu_launch.anonymous_slide_polls; h bytea;
begin
 if p_action is null or p_action not in ('read','vote') or p_token is null or p_token !~ '^[a-f0-9]{64}$' then
  raise exception 'Poll unavailable' using errcode='42501';
 end if;
 if p_action='vote' then
  select * into s from huayu_launch.anonymous_slide_polls where token_hash=sha256(convert_to(p_token,'UTF8')) for update;
 else
  select * into s from huayu_launch.anonymous_slide_polls where token_hash=sha256(convert_to(p_token,'UTF8'));
 end if;
 if s.id is null or s.ended is not null or s.expires<=now() then return jsonb_build_object('ok',true,'open',false);end if;
 if p_action='read' then return jsonb_build_object('ok',true,'open',true,'prompt',s.prompt,'choices',s.choices);end if;
 if p_choice is null or p_choice not between 1 and 4 or p_voter is null or p_voter !~ '^[a-f0-9]{64}$' then
  raise exception 'Invalid vote' using errcode='22023';
 end if;
 -- The random browser token is not an account or a seat; salt it with this poll id.
 h:=sha256(convert_to(s.id::text||':'||p_voter,'UTF8'));
 if not exists(select 1 from huayu_launch.anonymous_slide_votes where poll=s.id and voter_hash=h)
    and (select count(*) from huayu_launch.anonymous_slide_votes where poll=s.id)>=300 then
  raise exception 'Poll response limit reached' using errcode='54000';
 end if;
 insert into huayu_launch.anonymous_slide_votes(poll,voter_hash,choice) values(s.id,h,p_choice)
 on conflict(poll,voter_hash) do update set choice=excluded.choice;
 return jsonb_build_object('ok',true,'open',true,'choice',p_choice);
end
$fn$;
revoke all on function public.huayu_launch_anonymous_poll_teacher(text,uuid,uuid,integer,integer,uuid) from public,anon,authenticated;
revoke all on function public.huayu_launch_anonymous_poll_guest(text,text,text,integer) from public,anon,authenticated;
grant execute on function public.huayu_launch_anonymous_poll_teacher(text,uuid,uuid,integer,integer,uuid) to authenticated;
grant execute on function public.huayu_launch_anonymous_poll_guest(text,text,text,integer) to anon,authenticated;
commit;
