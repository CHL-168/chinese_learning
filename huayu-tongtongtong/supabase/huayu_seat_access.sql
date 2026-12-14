begin;
create table if not exists huayu_launch.seat_activities (
 link uuid primary key references huayu_launch.links(id) on delete cascade,
 class uuid not null references huayu_launch.history_classes(id) on delete restrict,
 token text not null check(token ~ '^[0-9a-f]{64}$')
);
create table if not exists huayu_launch.seat_roster (
 class uuid not null references huayu_launch.history_classes(id) on delete cascade,
 seat text not null check(seat ~ '^[1-9][0-9]{0,3}$'),
 student uuid not null references huayu_launch.learners(id) on delete cascade,
 primary key(class,seat), unique(class,student)
);
create table if not exists huayu_launch.seat_passes (
 link uuid not null references huayu_launch.seat_activities(link) on delete cascade,
 student uuid not null references huayu_launch.learners(id) on delete cascade,
 seat text not null, proof bytea not null unique,
 expires timestamptz not null, failed integer not null default 0,
 claim uuid, claimed_at timestamptz, redeemed timestamptz,
 primary key(link,student)
);
alter table huayu_launch.seat_activities enable row level security;
alter table huayu_launch.seat_roster enable row level security;
alter table huayu_launch.seat_passes enable row level security;
revoke all on huayu_launch.seat_activities,huayu_launch.seat_roster,huayu_launch.seat_passes from public,anon,authenticated;

create or replace function huayu_launch.entry(p_token text, me uuid)
returns huayu_launch.links language sql stable security definer set search_path to ''
as $entry$
 select l from huayu_launch.links l join huayu_launch.learners a on a.owner=l.owner and a.id=me and a.enabled
 where p_token ~ '^[a-f0-9]{64}$' and l.hash=sha256(convert_to(p_token,'UTF8')) and not l.closed
 and l.expires>now() and huayu_suite.is_teacher(l.owner)
 and (
  not exists(select 1 from huayu_launch.seat_activities x where x.link=l.id)
  or exists(select 1 from huayu_launch.seat_activities x join huayu_launch.seat_roster y on y.class=x.class
      join huayu_launch.seat_passes p on p.link=x.link and p.student=y.student and p.seat=y.seat
      where x.link=l.id and y.student=me and p.redeemed is not null)
 )
$entry$;

create or replace function public.huayu_launch_issue_seat(p_class uuid,p_unit uuid,p_kind text,p_seat text,p_code text,p_replace boolean default false)
returns jsonb language plpgsql security definer set search_path to ''
as $issue$
declare me uuid:=auth.uid(); student_id uuid; seat_no text:=ltrim(trim(p_seat),'0'); ident uuid; raw text; made jsonb; until_at timestamptz;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false)
   or p_kind is null or p_kind not in('study','exam') or coalesce(seat_no,'') !~ '^[1-9][0-9]{0,3}$'
   or not exists(select 1 from huayu_launch.history_classes where id=p_class and owner=me)
   or not exists(select 1 from huayu_launch.units where id=p_unit and owner=me) then
  raise exception 'Class or approved lesson not available' using errcode='42501';
 end if;
 select id into student_id from huayu_launch.learners where owner=me and code=p_code and enabled;
 if student_id is null then raise exception 'Student is not in this teacher account' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(me::text,93));
 if exists(select 1 from huayu_launch.seat_roster where class=p_class and ((seat=seat_no and student<>student_id) or (student=student_id and seat<>seat_no))) then
  return jsonb_build_object('ok',false,'error','此座號已配對其他學習者，或此學習者在本班已有座號。');
 end if;
 insert into huayu_launch.seat_roster(class,seat,student) values(p_class,seat_no,student_id) on conflict(class,seat) do nothing;
 select l.id,l.expires into ident,until_at
 from huayu_launch.seat_activities x join huayu_launch.links l on l.id=x.link
 where x.class=p_class and l.unit=p_unit and l.owner=me and l.kind=p_kind and not l.closed and l.expires>now()
 order by l.expires desc limit 1;
 if ident is null then
  made:=public.huayu_launch_publish(p_unit,p_kind);
  ident:=(made->>'id')::uuid;
  update huayu_launch.links set expires=now()+interval '7 days' where id=ident and owner=me returning expires into until_at;
  insert into huayu_launch.seat_activities(link,class,token) values(ident,p_class,made->>'token');
  insert into huayu_launch.history_link_classes(link,class) values(ident,p_class);
 end if;
 if not p_replace and exists(select 1 from huayu_launch.seat_passes where link=ident and student=student_id and expires>now() and failed<5) then
   return jsonb_build_object('ok',false,'error','這位學生已有個人連結。如需補發，請使用「補發」；舊啟用連結會失效。');
 end if;
 raw:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 insert into huayu_launch.seat_passes as p(link,student,seat,proof,expires)
 values(ident,student_id,seat_no,sha256(convert_to(raw,'UTF8')),least(until_at,now()+interval '24 hours'))
 on conflict(link,student) do update set proof=excluded.proof,expires=excluded.expires,failed=0,claim=null,claimed_at=null;
 return jsonb_build_object('ok',true,'token',raw,'seat',seat_no,'id',ident);
end $issue$;

create or replace function public.huayu_launch_seat_claim(p_token text,p_seat text)
returns jsonb language plpgsql security definer set search_path to ''
as $claim$
declare r record; hold uuid; seat_no text:=ltrim(trim(p_seat),'0');
begin
 if coalesce(p_token,'') !~ '^[a-f0-9]{64}$' or coalesce(seat_no,'') !~ '^[1-9][0-9]{0,3}$' then return null;end if;
 select p.link,p.student,p.seat,p.failed,u.email,x.token
 into r
 from huayu_launch.seat_passes p
 join huayu_launch.seat_activities x on x.link=p.link
 join huayu_launch.links l on l.id=p.link
 join huayu_launch.seat_roster y on y.class=x.class and y.student=p.student and y.seat=p.seat
 join huayu_launch.learners a on a.id=p.student and a.owner=l.owner and a.enabled
 join auth.users u on u.id=p.student and u.email=a.code||'@students.pilot.test' and u.email_confirmed_at is not null
 where p.proof=sha256(convert_to(p_token,'UTF8')) and p.expires>now() and p.failed<5 and p.claim is null
 and not l.closed and l.expires>now() and huayu_suite.is_teacher(l.owner)
 for update of p;
 if not found then return null;end if;
 if r.seat<>seat_no then
  update huayu_launch.seat_passes set failed=failed+1 where link=r.link and student=r.student;
  return null;
 end if;
 hold:=gen_random_uuid();
 update huayu_launch.seat_passes set claim=hold,claimed_at=now() where link=r.link and student=r.student;
 return jsonb_build_object('hold',hold,'student',r.student,'email',r.email,'activity',r.token);
end $claim$;

create or replace function public.huayu_launch_seat_finish(p_claim uuid,p_ok boolean)
returns boolean language plpgsql security definer set search_path to ''
as $finish$
declare n integer;
begin
 if p_claim is null or p_ok is null then return false;end if;
 if p_ok then
  update huayu_launch.seat_passes p set redeemed=now()
  from huayu_launch.links l where p.claim=p_claim and p.link=l.id
  and p.claimed_at>now()-interval '90 seconds' and not l.closed and l.expires>now();
 else
  update huayu_launch.seat_passes set claim=null,claimed_at=null,failed=failed+1 where claim=p_claim;
 end if;
 get diagnostics n=row_count;
 return n=1;
end $finish$;
revoke all on function public.huayu_launch_issue_seat(uuid,uuid,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.huayu_launch_issue_seat(uuid,uuid,text,text,text,boolean) to authenticated;
revoke all on function public.huayu_launch_seat_claim(text,text),public.huayu_launch_seat_finish(uuid,boolean) from public,anon,authenticated;
grant execute on function public.huayu_launch_seat_claim(text,text),public.huayu_launch_seat_finish(uuid,boolean) to service_role;
commit;
