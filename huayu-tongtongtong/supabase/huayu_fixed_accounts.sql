-- Fixed student accounts. No DDL against Auth and no changes to existing accounts,
-- seat assignments, invitations, materials or work on installation.
begin;
create schema huayu_fixed;
revoke all on schema huayu_fixed from public,anon,authenticated;
create table huayu_fixed.reserve (
 class uuid references huayu_launch.history_classes(id) on delete cascade,
 seat text check(seat~'^[1-9][0-9]{0,3}$'),
 reservation uuid unique default gen_random_uuid() not null,
 code text unique default ('h'||left(replace(gen_random_uuid()::text,'-',''),15)) not null,
 lease uuid, leased_at timestamptz,
 primary key(class,seat)
);
create table huayu_fixed.identity (
 student uuid primary key references huayu_launch.learners(id) on delete cascade
);
create table huayu_fixed.legacy_access (
 student uuid not null references huayu_fixed.identity(student) on delete cascade,
 link uuid not null references huayu_launch.links(id) on delete cascade,
 primary key(student,link)
);
alter table huayu_fixed.legacy_access enable row level security;
alter table huayu_fixed.identity enable row level security;
create table huayu_fixed.alias (
 link uuid primary key references huayu_launch.links(id) on delete cascade,
 class uuid not null references huayu_launch.history_classes(id) on delete cascade,
 token text not null unique default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','')
);
alter table huayu_fixed.alias enable row level security;
create table huayu_fixed.entry_backup(
 copy int primary key check(copy=1), definition text not null, candidate_md5 text not null
);
alter table huayu_fixed.entry_backup enable row level security;
create table huayu_fixed.log (
 owner uuid not null, at timestamptz not null default now(), class uuid not null,
 seat text not null, action text not null check(action in ('created','reset','mapped'))
);
create index on huayu_fixed.log(owner,at);
alter table huayu_fixed.reserve enable row level security;
alter table huayu_fixed.log enable row level security;
revoke all on all tables in schema huayu_fixed from public,anon,authenticated;
-- Work seen in the same class is evidence that a learner must be mapped explicitly;
-- the app never guesses based on name, label, seat, or past working sequence.
create function huayu_fixed.unmapped(c uuid,me uuid) returns jsonb language sql stable set search_path='' as $$
select coalesce(jsonb_agg(jsonb_build_object('code',a.code,'label',a.label) order by a.code),'[]'::jsonb)
from huayu_launch.learners a where a.owner=me and exists (
 select from huayu_launch.work w join huayu_launch.history_link_classes h on h.link=w.link
 join huayu_launch.links l on l.id=w.link and l.owner=me where h.class=c and w.student=a.id
) and not exists(select from huayu_launch.seat_roster s where s.class=c and s.student=a.id);
$$;
-- First activation/reset of an existing identity freezes only that identity's
-- exact pre-existing work links, retaining historical access without allowing
-- arbitrary legacy classroom links. New accounts can never gain grandfathered grants.
create function huayu_fixed.scope_existing(p_student uuid,p_owner uuid)
returns void language plpgsql set search_path='' as $$
begin
 insert into huayu_fixed.identity(student) values(p_student) on conflict do nothing;
 if found then
  insert into huayu_fixed.legacy_access(student,link)
  select distinct p_student,w.link from huayu_launch.work w
  join huayu_launch.links l on l.id=w.link and l.owner=p_owner
  where w.student=p_student;
 end if;
end $$;
revoke all on function huayu_fixed.scope_existing(uuid,uuid) from public,anon,authenticated;
create function public.huayu_launch_fixed_roster(p_class uuid,p_action text default 'list',p_seat text default null,p_code text default null,p_size int default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); retained huayu_fixed.reserve; old uuid;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) or
   not exists(select from huayu_launch.history_classes where id=p_class and owner=me)
 then raise exception 'Class unavailable' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(me::text,93));
 if p_action='list' then
  return jsonb_build_object('rows',(select coalesce(jsonb_agg(
   jsonb_build_object('seat',s.seat,'code',a.code,'label',a.label,'enabled',a.enabled) order by length(s.seat),s.seat),'[]')
   from huayu_launch.seat_roster s join huayu_launch.learners a on a.id=s.student and a.owner=me where s.class=p_class),
   'unmapped',huayu_fixed.unmapped(p_class,me));
 end if;
 if coalesce(p_seat,'')!~'^[1-9][0-9]{0,3}$' then raise exception 'Seat required'; end if;
 if p_action='map' then
  select a.id into old from huayu_launch.learners a
  where a.owner=me and a.code=p_code and p_code~'^h[a-f0-9]{15}$'
   and (not a.enabled or exists(select from auth.users u where u.id=a.id and u.email=a.code||'@students.pilot.test' and u.email_confirmed_at is not null))
   and not coalesce(huayu_suite.is_teacher(a.id),false);
  if old is null or exists(select from huayu_launch.seat_roster where class=p_class and (seat=p_seat or student=old)) or
      exists(select from huayu_fixed.reserve where class=p_class and seat=p_seat)
  then raise exception 'Existing seat or account could not be verified'; end if;
  insert into huayu_launch.seat_roster(class,seat,student) values(p_class,p_seat,old);
  perform huayu_fixed.scope_existing(old,me);
  insert into huayu_fixed.log(owner,class,seat,action) values(me,p_class,p_seat,'mapped');
  return '{"ok":true}';
 end if;
 if p_action='reserve' then
  if p_size is null or p_size not between 1 and 100 or p_seat::int>p_size then raise exception 'Headcount invalid';end if;
  if exists(select from huayu_launch.seat_roster where class=p_class and seat=p_seat)
  then return '{"existing":true}';end if;
  if huayu_fixed.unmapped(p_class,me)<>'[]' then raise exception 'Map original accounts before creating seats';end if;
  if not exists(select from huayu_fixed.reserve where class=p_class and seat=p_seat)
    and ((select count(*) from huayu_fixed.log where owner=me and action='created' and at>now()-interval '24 hours')
    +(select count(*) from huayu_fixed.reserve r join huayu_launch.history_classes c on c.id=r.class where c.owner=me))>=150
  then raise exception 'Daily creation limit';end if;
  insert into huayu_fixed.reserve(class,seat) values(p_class,p_seat) on conflict do nothing;
  update huayu_fixed.reserve set lease=gen_random_uuid(),leased_at=clock_timestamp()
   where class=p_class and seat=p_seat and (lease is null or leased_at<clock_timestamp()-interval '120 seconds') returning * into retained;
  if not found then return '{"pending":true}';end if;
  return jsonb_build_object('reservation',retained.reservation,'lease',retained.lease,'code',retained.code);
 end if;
 if p_action='reset' then
  select a.id into old from huayu_launch.seat_roster s join huayu_launch.learners a on a.id=s.student
   join auth.users u on u.id=a.id and u.email=a.code||'@students.pilot.test' and u.email_confirmed_at is not null
   where s.class=p_class and s.seat=p_seat and a.owner=me and a.enabled and a.code=p_code
    and p_code~'^h[a-f0-9]{15}$' and not coalesce(huayu_suite.is_teacher(a.id),false);
  if old is null then raise exception 'Account unavailable';end if;
  if (select count(*) from huayu_fixed.log where owner=me and action='reset' and at>now()-interval '24 hours')>=100
     or exists(select from huayu_fixed.log where owner=me and class=p_class and seat=p_seat and action='reset' and at>now()-interval '2 minutes')
  then raise exception 'Recent reset already requested';end if;
  perform huayu_fixed.scope_existing(old,me);
  insert into huayu_fixed.log(owner,class,seat,action) values(me,p_class,p_seat,'reset');
  return jsonb_build_object('id',old);
 end if;
 raise exception 'Unsupported action';
end $$;
create function public.huayu_launch_fixed_finish(p_lease uuid,p_reset boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare own uuid; who uuid; saved huayu_fixed.reserve;
begin
 select c.owner into own from huayu_fixed.reserve p join huayu_launch.history_classes c on c.id=p.class
 where p.lease=p_lease;
 if own is null or not coalesce(huayu_suite.is_teacher(own),false) then raise exception 'Missing reservation';end if;
 perform pg_advisory_xact_lock(hashtextextended(own::text,93));
 select * into strict saved from huayu_fixed.reserve where lease=p_lease for update;
 if saved.leased_at<clock_timestamp()-interval '120 seconds' then raise exception 'Expired reservation';end if;
 if p_reset then update huayu_fixed.reserve set lease=null,leased_at=null where lease=p_lease;return '{"ok":true}';end if;
 select u.id into strict who from auth.users u where u.email=saved.code||'@students.pilot.test' and
  u.email_confirmed_at is not null and u.raw_app_meta_data->>'fixed_reservation'=saved.reservation::text;
 if coalesce(huayu_suite.is_teacher(who),false) or huayu_fixed.unmapped(saved.class,own)<>'[]' then
  raise exception 'Reservation no longer valid';
 end if;
 insert into huayu_launch.learners(id,owner,code,label,enabled) values(who,own,saved.code,'座號 '||saved.seat,true);
 delete from huayu_fixed.reserve where lease=p_lease;
 insert into huayu_launch.seat_roster(class,seat,student) values(saved.class,saved.seat,who);
 insert into huayu_fixed.identity(student) values(who);
 insert into huayu_fixed.log(owner,class,seat,action) values(own,saved.class,saved.seat,'created');
 return jsonb_build_object('id',who);
end $$;
-- Guardian for ambiguous account creation: find only this reservation's exact Auth
-- account, and only while it still has no learner record. Never infer identity.
create function public.huayu_launch_fixed_pending_auth(p_lease uuid)
returns uuid language sql stable security definer set search_path='' as $$
 select u.id from huayu_fixed.reserve r join auth.users u on u.email=r.code||'@students.pilot.test'
 where r.lease=p_lease and leased_at>clock_timestamp()-interval '120 seconds'
 and u.raw_app_meta_data->>'fixed_reservation'=r.reservation::text and u.email_confirmed_at is not null
 and not exists(select from huayu_launch.learners a where a.id=u.id);
$$;
revoke all on function public.huayu_launch_fixed_roster(uuid,text,text,text,int),
 public.huayu_launch_fixed_finish(uuid,boolean),public.huayu_launch_fixed_pending_auth(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_fixed_roster(uuid,text,text,text,int) to authenticated;
grant execute on function public.huayu_launch_fixed_finish(uuid,boolean),public.huayu_launch_fixed_pending_auth(uuid) to service_role;

-- Legacy single-seat issuance and new provisioning must not race for one seat.
create function huayu_fixed.guard_reserve() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from huayu_fixed.reserve p where p.class=new.class and p.seat=new.seat) then
  raise exception 'A fixed student account is being provisioned for this seat';
 end if;
 return new;
end $$;
create trigger huayu_fixed_reserved_seat before insert on huayu_launch.seat_roster
 for each row execute function huayu_fixed.guard_reserve();

-- Issue a separate shared token for the exact same ACTIVE seat-only lesson,
-- never expose the old token or alter its seat/session rules.
create function public.huayu_launch_fixed_invite(p_link uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); cl uuid; t text;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception 'Teacher required' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(me::text,93));
 select c.id into cl from huayu_launch.links l join huayu_launch.seat_activities s on s.link=l.id
 join huayu_launch.history_link_classes h on h.link=l.id and h.class=s.class
 join huayu_launch.history_classes c on c.id=s.class and c.owner=l.owner
 where l.id=p_link and l.owner=me and not l.closed and l.expires>now() and l.kind in ('study','exam')
 and exists(select from huayu_launch.seat_roster r join huayu_launch.learners a on a.id=r.student and a.owner=me and a.enabled where r.class=c.id);
 if cl is null then raise exception 'No active seat activity found' using errcode='42501';end if;
 insert into huayu_fixed.alias(link,class) values(p_link,cl) on conflict(link) do nothing;
 select token into strict t from huayu_fixed.alias where link=p_link and class=cl;
 return jsonb_build_object('id',p_link,'token',t);
end $$;
revoke all on function public.huayu_launch_fixed_invite(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_fixed_invite(uuid) to authenticated;

create function huayu_fixed.alias_allowed(link_key uuid,owner_key uuid,p_token text,sid uuid)
returns boolean language sql stable set search_path='' as $$
 select sid=auth.uid() and coalesce((auth.jwt()->'amr') @> '[{"method":"password"}]'::jsonb,false)
 and exists(select 1 from huayu_fixed.alias z
  join huayu_launch.history_classes c on c.id=z.class and c.owner=owner_key
  join huayu_launch.history_link_classes h on h.link=z.link and h.class=c.id
  join huayu_launch.seat_activities sa on sa.link=z.link and sa.class=c.id
  join huayu_launch.seat_roster r on r.class=c.id and r.student=sid
  join huayu_launch.learners a on a.id=r.student and a.enabled and a.owner=owner_key
  where z.link=link_key and z.token=p_token);
$$;
revoke all on function huayu_fixed.alias_allowed(uuid,uuid,text,uuid) from public,anon,authenticated;

-- Wrap only the narrow token and seat predicates. Only the new separate
-- alias can use the additional enrollment+password path. Expiry, owner,
-- learner enabled status, snapshot class, and original token gates remain.
do $guard$
declare oid regprocedure:='huayu_launch.entry(text,uuid)'::regprocedure; def text; staged text;
 owner_anchor text:='and l.expires>now() and huayu_suite.is_teacher(l.owner)';
 hash_anchor text:='l.hash=sha256(convert_to(p_token,''UTF8''))';
 seat_anchor text:='not exists(select 1 from huayu_launch.seat_activities x where x.link=l.id)';
 alias_check text:='huayu_fixed.alias_allowed(l.id,l.owner,p_token,me)';
begin
 select pg_get_functiondef(oid) into def;
 if not (def like '%huayu_launch.lesson_snapshots%' and def like '%huayu_launch.seat_passes%' and
  length(def)-length(replace(def,owner_anchor,''))=length(owner_anchor) and
  length(def)-length(replace(def,hash_anchor,''))=length(hash_anchor) and
  length(def)-length(replace(def,seat_anchor,''))=length(seat_anchor)) then
  raise exception 'Entry definition changed; inspect it before release';
 end if;
 staged:=replace(def,hash_anchor,'('||hash_anchor||' or '||alias_check||')');
 staged:=replace(staged,seat_anchor,alias_check||' or '||seat_anchor);
 staged:=replace(staged,owner_anchor,owner_anchor||$filter$
 and (
  not exists(select 1 from huayu_fixed.identity fa where fa.student=me)
  or (me=auth.uid() and exists (
    select 1 from huayu_launch.history_link_classes fhl
    join huayu_launch.history_classes fc on fc.id=fhl.class and fc.owner=l.owner
    join huayu_launch.seat_roster fr on fr.class=fc.id and fr.student=me
    where fhl.link=l.id
  ))
  or (me=auth.uid() and l.hash=sha256(convert_to(p_token,'UTF8'))
      and exists(select 1 from huayu_fixed.legacy_access fl where fl.student=me and fl.link=l.id))
 )
$filter$);
 execute staged;
 insert into huayu_fixed.entry_backup(copy,definition,candidate_md5) values(1,def,md5(pg_get_functiondef(oid)));
end $guard$;
notify pgrst,'reload schema';
commit;
