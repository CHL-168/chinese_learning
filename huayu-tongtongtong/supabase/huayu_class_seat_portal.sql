-- Additive class-wide seat login. Apply only after fixed accounts, course home,
-- class question, slide storage and independent snapshots. No existing identity,
-- password, link, work or approved material is rewritten on installation.
begin;
set local lock_timeout='3s';
create table if not exists huayu_fixed.class_portal(
 class uuid primary key references huayu_launch.history_classes(id) on delete cascade,
 token text unique not null default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','') check(token~'^[a-f0-9]{64}$'),
 enabled boolean not null default true
);
create table if not exists huayu_fixed.class_device(
 class uuid not null references huayu_launch.history_classes(id) on delete cascade,
 student uuid not null references huayu_launch.learners(id) on delete cascade,
 device_hash bytea, active_session uuid, until_at timestamptz,
 claim uuid unique, claim_device_hash bytea, claimed_at timestamptz,
 primary key(class,student), unique(class,device_hash)
);
-- Retain tombstones even when Auth deletes a session; a previously issued JWT
-- must never regain the legacy authorization path just because it was revoked.
create table if not exists huayu_fixed.class_session(
 session uuid primary key, class uuid not null, student uuid not null, issued_at timestamptz not null default now()
);
create index if not exists class_session_student on huayu_fixed.class_session(student,class);
create table if not exists huayu_fixed.class_claim_log(
 class uuid not null references huayu_launch.history_classes(id) on delete cascade,
 seat text not null, device_hash bytea not null, at timestamptz not null default now()
);
create index if not exists class_claim_log_class_time on huayu_fixed.class_claim_log(class,at);
create table if not exists huayu_fixed.class_device_reset_log(
 class uuid not null references huayu_launch.history_classes(id) on delete cascade,
 student uuid not null, at timestamptz not null default now()
);
alter table huayu_fixed.class_portal enable row level security;
alter table huayu_fixed.class_device enable row level security;
alter table huayu_fixed.class_session enable row level security;
alter table huayu_fixed.class_claim_log enable row level security;
alter table huayu_fixed.class_device_reset_log enable row level security;
revoke all on huayu_fixed.class_portal,huayu_fixed.class_device,huayu_fixed.class_session,huayu_fixed.class_claim_log,huayu_fixed.class_device_reset_log from public,anon,authenticated;

create or replace function huayu_fixed.class_session_active(sid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from huayu_fixed.class_session s
  join huayu_fixed.class_device d on d.class=s.class and d.student=s.student and d.active_session=s.session and d.device_hash is not null and d.until_at>now()
  join huayu_fixed.class_portal p on p.class=s.class and p.enabled
  join huayu_launch.history_classes c on c.id=s.class and huayu_suite.is_teacher(c.owner)
  join huayu_launch.seat_roster r on r.class=c.id and r.student=s.student
  join huayu_launch.learners a on a.id=r.student and a.owner=c.owner and a.enabled
  join auth.users u on u.id=a.id and u.email=a.code||'@students.pilot.test' and u.email_confirmed_at is not null
  join auth.sessions g on g.id=s.session and g.user_id=a.id where s.session=sid)
$$;
create or replace function huayu_fixed.class_session_current() returns uuid language sql stable security definer set search_path='' as $$
 select s.class from huayu_fixed.class_session s where s.session::text=(auth.jwt()->>'session_id')
 and s.student=auth.uid() and huayu_fixed.class_session_active(s.session)
$$;
create or replace function huayu_fixed.class_session_known() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from huayu_fixed.class_session s where s.session::text=(auth.jwt()->>'session_id'))
$$;
-- A known but reset, expired or wrong-class session fails closed. Existing
-- password and individual-link Auth sessions take their original paths unchanged.
create or replace function huayu_fixed.class_session_allows(c uuid,me uuid) returns boolean language sql stable security definer set search_path='' as $$
 select not huayu_fixed.class_session_known() or coalesce(me=auth.uid() and huayu_fixed.class_session_current()=c,false)
$$;
create or replace function huayu_fixed.class_link_allows(l uuid,me uuid) returns boolean language sql stable security definer set search_path='' as $$
 select not huayu_fixed.class_session_known() or exists(select 1 from huayu_launch.history_link_classes h where h.link=l and huayu_fixed.class_session_allows(h.class,me))
$$;
create or replace function huayu_fixed.class_legacy_seat_allows(l uuid,me uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from huayu_launch.seat_activities a where a.link=l and me=auth.uid() and a.class=huayu_fixed.class_session_current())
$$;
revoke all on function huayu_fixed.class_session_active(uuid),huayu_fixed.class_session_current(),huayu_fixed.class_session_known(),huayu_fixed.class_session_allows(uuid,uuid),huayu_fixed.class_link_allows(uuid,uuid),huayu_fixed.class_legacy_seat_allows(uuid,uuid) from public,anon,authenticated;
grant execute on function huayu_fixed.class_session_active(uuid) to service_role;
-- Expose a service RPC rather than the private schema.
create or replace function public.huayu_launch_class_seat_active(p_session uuid) returns boolean language sql stable security definer set search_path='' as $$ select huayu_fixed.class_session_active(p_session) $$;
revoke all on function public.huayu_launch_class_seat_active(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_class_seat_active(uuid) to service_role;

create or replace function public.huayu_launch_class_seat_logout(p_session uuid) returns boolean language sql security definer set search_path='' as $$
 with ended as (update huayu_fixed.class_device set active_session=null,until_at=null where active_session=p_session returning 1) select exists(select 1 from ended)
$$;
revoke all on function public.huayu_launch_class_seat_logout(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_class_seat_logout(uuid) to service_role;

-- Class owner only. Reset changes device/claim state, never historical work or
-- fixed credentials, and leaves the class-wide token unchanged.
create or replace function public.huayu_launch_class_seat_manage(p_action text,p_class uuid,p_seat text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); who uuid; portal huayu_fixed.class_portal; roster jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) or not exists(select 1 from huayu_launch.history_classes where id=p_class and owner=me) then raise exception 'Class unavailable' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('class-seat:'||p_class::text,0));
 select * into portal from huayu_fixed.class_portal where class=p_class;
 if p_action='issue' then
  if not exists(select 1 from huayu_launch.seat_roster r join huayu_launch.learners a on a.id=r.student and a.owner=me and a.enabled join auth.users u on u.id=a.id and u.email=a.code||'@students.pilot.test' and u.email_confirmed_at is not null where r.class=p_class) then return jsonb_build_object('ok',false,'reason','roster_required');end if;
  insert into huayu_fixed.class_portal(class) values(p_class) on conflict(class) do update set enabled=true returning * into portal;
  return jsonb_build_object('ok',true,'token',portal.token);
 elsif p_action='close' then
  update huayu_fixed.class_portal set enabled=false where class=p_class;
  update huayu_fixed.class_device set active_session=null,until_at=null,claim=null,claim_device_hash=null,claimed_at=null where class=p_class;
  return '{"ok":true}';
 elsif p_action='reset' then
  select r.student into who from huayu_launch.seat_roster r join huayu_launch.learners a on a.id=r.student and a.owner=me where r.class=p_class and r.seat=p_seat;
  if who is null then raise exception 'Seat unavailable' using errcode='42501';end if;
  if (select count(*) from huayu_fixed.class_device_reset_log where class=p_class and at>now()-interval '24 hours')>=150 then raise exception 'Reset limit' using errcode='54000';end if;
  insert into huayu_fixed.class_device_reset_log(class,student) values(p_class,who);
  update huayu_fixed.class_device set device_hash=null,active_session=null,until_at=null,claim=null,claim_device_hash=null,claimed_at=null where class=p_class and student=who;
  return '{"ok":true}';
 elsif p_action='list' then
  select coalesce(jsonb_agg(jsonb_build_object('seat',r.seat,'enabled',a.enabled,'eligible',a.enabled and u.id is not null and not coalesce(huayu_suite.is_teacher(a.id),false),'bound',d.device_hash is not null) order by length(r.seat),r.seat),'[]') into roster
   from huayu_launch.seat_roster r join huayu_launch.learners a on a.id=r.student and a.owner=me
   left join auth.users u on u.id=a.id and u.email=a.code||'@students.pilot.test' and u.email_confirmed_at is not null
   left join huayu_fixed.class_device d on d.class=r.class and d.student=r.student where r.class=p_class;
  return jsonb_build_object('ok',true,'enabled',coalesce(portal.enabled,false),'rows',roster);
 end if;
 raise exception 'Unsupported action' using errcode='22023';
end $$;
revoke all on function public.huayu_launch_class_seat_manage(text,uuid,text) from public,anon,authenticated;
grant execute on function public.huayu_launch_class_seat_manage(text,uuid,text) to authenticated;

-- Only the trusted Edge can claim/bind. The URL authenticates the class, not
-- the student; first claim is intentionally a seat-only workflow. Classroom
-- limit, per-seat and per-device throttles prevent unbounded Auth issuance.
create or replace function public.huayu_launch_class_seat_claim(p_token text,p_seat text,p_device text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare cl uuid; own uuid; who uuid; mail text; seatno text:=ltrim(trim(p_seat),'0'); dh bytea; rec huayu_fixed.class_device; hold uuid;
begin
 if coalesce(p_token,'')!~'^[a-f0-9]{64}$' or coalesce(p_device,'')!~'^[a-f0-9]{64}$' or coalesce(seatno,'')!~'^[1-9][0-9]{0,3}$' then return jsonb_build_object('ok',false,'reason','unavailable');end if;
 select c.id,c.owner into cl,own from huayu_fixed.class_portal p join huayu_launch.history_classes c on c.id=p.class and huayu_suite.is_teacher(c.owner) where p.token=p_token and p.enabled;
 if cl is null then return jsonb_build_object('ok',false,'reason','unavailable');end if;
 perform pg_advisory_xact_lock(hashtextextended('class-seat:'||cl::text,0));
 if not exists(select 1 from huayu_fixed.class_portal where class=cl and token=p_token and enabled) then return jsonb_build_object('ok',false,'reason','unavailable');end if;
 dh:=sha256(convert_to(p_device,'UTF8'));
 delete from huayu_fixed.class_claim_log where class=cl and at<now()-interval '10 minutes';
 if (select count(*) from huayu_fixed.class_claim_log where class=cl)>=600 or (select count(*) from huayu_fixed.class_claim_log where class=cl and seat=seatno and at>now()-interval '5 minutes')>=12 or (select count(*) from huayu_fixed.class_claim_log where class=cl and device_hash=dh and at>now()-interval '5 minutes')>=12 then return jsonb_build_object('ok',false,'reason','throttled');end if;
 insert into huayu_fixed.class_claim_log(class,seat,device_hash) values(cl,seatno,dh);
 select a.id,u.email into who,mail from huayu_launch.seat_roster r join huayu_launch.learners a on a.id=r.student and a.owner=own and a.enabled
 join auth.users u on u.id=a.id and u.email=a.code||'@students.pilot.test' and u.email_confirmed_at is not null
 where r.class=cl and r.seat=seatno and not coalesce(huayu_suite.is_teacher(a.id),false);
 if who is null then return jsonb_build_object('ok',false,'reason','unavailable');end if;
 if exists(select 1 from huayu_fixed.class_device d where d.class=cl and d.student<>who and (d.device_hash=dh or (d.claim_device_hash=dh and d.claimed_at>now()-interval '90 seconds'))) then return jsonb_build_object('ok',false,'reason','device_other');end if;
 insert into huayu_fixed.class_device(class,student) values(cl,who) on conflict do nothing;
 select * into rec from huayu_fixed.class_device where class=cl and student=who for update;
 if rec.device_hash is not null and rec.device_hash<>dh then return jsonb_build_object('ok',false,'reason','bound');end if;
 if rec.claim is not null and rec.claimed_at>now()-interval '90 seconds' then return jsonb_build_object('ok',false,'reason','pending');end if;
 hold:=gen_random_uuid();update huayu_fixed.class_device d set claim=hold,claim_device_hash=dh,claimed_at=now() where d.class=cl and d.student=who;
 return jsonb_build_object('ok',true,'hold',hold,'student',who,'email',mail);
end $$;
create or replace function public.huayu_launch_class_seat_bind(p_claim uuid,p_session uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare d huayu_fixed.class_device; seatno text; class_title text;
begin
 select * into d from huayu_fixed.class_device v where v.claim=p_claim;
 if not found then return null;end if;
 perform pg_advisory_xact_lock(hashtextextended('class-seat:'||d.class::text,0));
 select * into d from huayu_fixed.class_device v where v.claim=p_claim for update;
 if not found or d.claimed_at<now()-interval '90 seconds' or d.claim_device_hash is null or (d.device_hash is not null and d.device_hash<>d.claim_device_hash) then return null;end if;
 select r.seat,c.label into seatno,class_title from huayu_launch.seat_roster r join huayu_launch.history_classes c on c.id=r.class and huayu_suite.is_teacher(c.owner)
 join huayu_fixed.class_portal p on p.class=c.id and p.enabled join huayu_launch.learners a on a.id=r.student and a.owner=c.owner and a.enabled
 join auth.users u on u.id=a.id and u.email=a.code||'@students.pilot.test' and u.email_confirmed_at is not null join auth.sessions s on s.id=p_session and s.user_id=a.id where r.class=d.class and r.student=d.student;
 if not found then return null;end if;
 if exists(select 1 from huayu_fixed.class_device v where v.class=d.class and v.student<>d.student and v.device_hash=d.claim_device_hash) then return null;end if;
 insert into huayu_fixed.class_session(session,class,student) values(p_session,d.class,d.student);
 update huayu_fixed.class_device v set device_hash=d.claim_device_hash,active_session=p_session,until_at=now()+interval '2 hours',claim=null,claim_device_hash=null,claimed_at=null where v.class=d.class and v.student=d.student;
 return jsonb_build_object('ok',true,'classId',d.class,'student',d.student,'seat',seatno,'classLabel',class_title);
end $$;
create or replace function public.huayu_launch_class_seat_abandon(p_claim uuid) returns boolean language sql security definer set search_path='' as $$
 with cleared as (update huayu_fixed.class_device set claim=null,claimed_at=null,claim_device_hash=null where claim=p_claim returning 1) select exists(select 1 from cleared)
$$;
revoke all on function public.huayu_launch_class_seat_claim(text,text,text),public.huayu_launch_class_seat_bind(uuid,uuid),public.huayu_launch_class_seat_abandon(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_class_seat_claim(text,text,text),public.huayu_launch_class_seat_bind(uuid,uuid),public.huayu_launch_class_seat_abandon(uuid) to service_role;

-- Keep existing guarded entry. Insert ONLY narrow class session predicates;
-- fail closed when installed definitions differ. For an active class-seat
-- session the existing private legacy seat activity token is authorized by
-- membership, not by the old per-student proof. Never return it to guests.
do $guard$
declare body text:=pg_get_functiondef('huayu_launch.entry(text,uuid)'::regprocedure); anchor text:='and l.expires>now() and huayu_suite.is_teacher(l.owner)'; seat_anchor text:='not exists(select 1 from huayu_launch.seat_activities x where x.link=l.id)';
begin
 if position('huayu_fixed.class_link_allows' in body)=0 then
  if position('huayu_fixed.alias_allowed' in body)=0 or position('huayu_launch.lesson_snapshots' in body)=0 or length(body)-length(replace(body,anchor,''))<>length(anchor) or length(body)-length(replace(body,seat_anchor,''))<>length(seat_anchor) then raise exception 'Activity entry changed; inspect before release';end if;
  execute replace(replace(body,anchor,anchor||' and huayu_fixed.class_link_allows(l.id,me)'),seat_anchor,'huayu_fixed.class_legacy_seat_allows(l.id,me) or '||seat_anchor);
 end if;
end $guard$;

create or replace function huayu_launch.course_home_membership() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and not coalesce(huayu_suite.is_teacher(auth.uid()),false)
 and (huayu_fixed.class_session_current() is not null or (not huayu_fixed.class_session_known()
 and coalesce((auth.jwt()->'amr') @> '[{"method":"password"}]'::jsonb,false)
 and exists(select 1 from huayu_fixed.identity f join huayu_launch.learners a on a.id=f.student and a.enabled join huayu_launch.seat_roster r on r.student=a.id join huayu_launch.history_classes c on c.id=r.class and c.owner=a.owner where f.student=auth.uid())));
$$;
create or replace function huayu_launch.course_home_entry(p_link uuid) returns text language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); t text;
begin
 if not huayu_launch.course_home_membership() then return null;end if;
 for t in select distinct m.token from huayu_launch.links l join huayu_launch.units u on u.id=l.unit and u.owner=l.owner
 join huayu_launch.history_link_classes h on h.link=l.id join huayu_launch.history_classes c on c.id=h.class and c.owner=l.owner
 join huayu_launch.seat_roster r on r.class=c.id and r.student=me join huayu_launch.learners a on a.id=r.student and a.owner=l.owner and a.enabled
 cross join lateral (select z.token from huayu_fixed.alias z where z.link=l.id and z.class=c.id
 union select z.token from huayu_launch.class_invite_tokens z where z.link=l.id
 union select z.token from huayu_launch.seat_activities z where z.link=l.id and z.class=c.id and c.id=huayu_fixed.class_session_current()) m
 where l.id=p_link and huayu_fixed.class_session_allows(c.id,me) and l.kind in ('study','exam') and l.closed is false and l.expires>now()
 and jsonb_typeof(u.data->l.kind)='array' and u.data->l.kind->0 is not null
 loop if (huayu_launch.entry(t,me)).id=p_link then return t;end if;end loop;
 return null;
end $$;
revoke all on function huayu_launch.course_home_membership(),huayu_launch.course_home_entry(uuid) from public,anon,authenticated;

-- Existing slide read/write and Storage ownership restrictions remain; add the
-- class scope to their learner predicates. Keep old tokens/credentials usable.
do $guard$
declare body text; anchor text;
begin
 body:=pg_get_functiondef('public.huayu_launch_classroom_question(text,uuid,uuid,uuid,text,integer,integer,text)'::regprocedure);
 anchor:='where z.token_hash=sha256(convert_to(p_token,''UTF8'')) and not z.closed';
 if position('huayu_fixed.class_session_allows' in body)=0 then
  if length(body)-length(replace(body,anchor,''))<>length(anchor) then raise exception 'Slide share guard changed';end if;
  execute replace(body,anchor,anchor||' and huayu_fixed.class_session_allows(c.id,me)');
 end if;
 body:=pg_get_functiondef('huayu_launch.slide_image_can_download(text)'::regprocedure);anchor:='where a.path=p_path and huayu_suite.is_teacher(a.owner)';
 if position('huayu_fixed.class_session_allows' in body)=0 then
  if length(body)-length(replace(body,anchor,''))<>length(anchor) then raise exception 'Slide download guard changed';end if;
  execute replace(body,anchor,anchor||' and huayu_fixed.class_session_allows(c.id,auth.uid())');
 end if;
 body:=pg_get_functiondef('public.huayu_launch_slide_image_asset(text,uuid,text,uuid[],text,uuid,uuid)'::regprocedure);anchor:='where z.token_hash=sha256(convert_to(p_token,''UTF8'')) and not z.closed';
 if position('huayu_fixed.class_session_allows' in body)=0 then
  if length(body)-length(replace(body,anchor,''))<>length(anchor) then raise exception 'Slide asset guard changed';end if;
  execute replace(body,anchor,anchor||' and huayu_fixed.class_session_allows(c.id,me)');
 end if;
end $guard$;
-- A class learner sees only released, active persistent deck metadata. Tokens are
-- released one at a time, and the established classroom read RPC rechecks scope.
create or replace function public.huayu_launch_class_seat_decks() returns jsonb language plpgsql security definer set search_path='' as $$
declare cl uuid:=huayu_fixed.class_session_current(); items jsonb;
begin
 if cl is null then raise exception 'Class seat login required' using errcode='42501';end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',z.id,'title',u.title) order by z.created desc),'[]') into items
 from huayu_launch.class_question_shares z join huayu_launch.persistent_deck_tokens t on t.share_id=z.id join huayu_launch.units u on u.id=z.unit and u.owner=z.owner
 where z.class=cl and not z.closed and z.expires>now();return jsonb_build_object('items',items);
end $$;
create or replace function public.huayu_launch_class_seat_deck(p_share uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare cl uuid:=huayu_fixed.class_session_current(); t text;
begin
 select k.token into t from huayu_launch.persistent_deck_tokens k join huayu_launch.class_question_shares z on z.id=k.share_id where z.class=cl and z.id=p_share and not z.closed and z.expires>now();
 if t is null then raise exception 'Deck unavailable' using errcode='42501';end if;return jsonb_build_object('id',p_share,'token',t);
end $$;
revoke all on function public.huayu_launch_class_seat_decks(),public.huayu_launch_class_seat_deck(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_class_seat_decks(),public.huayu_launch_class_seat_deck(uuid) to authenticated;
commit;
notify pgrst,'reload schema';
