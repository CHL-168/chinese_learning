-- Synthetic, isolated base contract only. Auth and Storage already exist in
-- local Supabase (never create/replace auth.uid(), auth.jwt(), auth.users,
-- auth.sessions, storage.objects or storage policies with fixtures here).
create schema huayu_launch;
create schema huayu_suite;
create table huayu_suite.fixture_teachers(id uuid primary key references auth.users(id));
create function huayu_suite.is_teacher(me uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from huayu_suite.fixture_teachers where id=me) $$;
create table huayu_launch.history_classes(id uuid primary key,owner uuid not null references auth.users(id),label text not null,created timestamptz not null default now());
create table huayu_launch.learners(id uuid primary key references auth.users(id),owner uuid not null,code text not null unique,label text not null,enabled bool not null);
create table huayu_launch.seat_roster(class uuid not null references huayu_launch.history_classes(id),seat text not null,student uuid not null references huayu_launch.learners(id),primary key(class,seat),unique(class,student));
create table huayu_launch.units(id uuid primary key default gen_random_uuid(),owner uuid not null,title text not null,data jsonb not null,created timestamptz not null default now());
create table huayu_launch.links(id uuid primary key default gen_random_uuid(),owner uuid not null,unit uuid not null references huayu_launch.units(id),kind text not null,hash bytea not null unique,closed bool not null default false,expires timestamptz not null default now()+interval '1 day');
create table huayu_launch.history_link_classes(link uuid primary key references huayu_launch.links(id),class uuid not null references huayu_launch.history_classes(id));
create table huayu_launch.class_invite_tokens(link uuid primary key references huayu_launch.links(id),token text not null);
create table huayu_launch.seat_activities(link uuid primary key references huayu_launch.links(id),class uuid not null,token text not null);
create table huayu_launch.seat_passes(link uuid,student uuid,seat text,redeemed timestamptz,session_bound bool default false,active_until timestamptz,active_session uuid);
create table huayu_launch.teacher_material_library(id uuid primary key,owner uuid,title text,material jsonb,created_at timestamptz default now(),archived_at timestamptz);
create table huayu_launch.teacher_course_assignments(id uuid default gen_random_uuid(),owner uuid,material uuid,class uuid,created_at timestamptz,archived_at timestamptz);
create table huayu_launch.teacher_prep_drafts(id uuid primary key,owner uuid,title text,snapshot jsonb,updated_at timestamptz,revision int,step int);
create table huayu_launch.teacher_archived_versions(unit uuid primary key);
create table huayu_launch.work(id uuid primary key default gen_random_uuid(),link uuid,student uuid,step int,done bool default false,score int,total int,details jsonb,voice jsonb,feedback text,updated timestamptz default now());
create table huayu_launch.item_choices(work_id uuid,idx int,choice int,primary key(work_id,idx));
-- Preexisting untracked publisher contract needed by exact publish_class()
-- and audio format check needed by snapshot/legacy progress. These two
-- helpers are synthetic prerequisites, not a claim of exact production code.
create function huayu_launch.audio(s text) returns boolean language sql immutable set search_path='' as $$ select coalesce(length(s)<=470000 and s ~ '^data:audio/(mpeg|webm|mp4|ogg|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}$',false) $$;
create function public.huayu_launch_publish(p_unit uuid,p_kind text) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); raw text; ident uuid;
begin
 if not huayu_suite.is_teacher(me) or p_kind not in ('study','exam') or not exists(select from huayu_launch.units where id=p_unit and owner=me) then raise exception 'not owned' using errcode='42501';end if;
 raw:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 insert into huayu_launch.links(owner,unit,kind,hash) values(me,p_unit,p_kind,sha256(convert_to(raw,'UTF8'))) returning id into ident;
 return jsonb_build_object('id',ident,'token',raw);
end $$;
revoke all on function public.huayu_launch_publish(uuid,text) from public,anon,authenticated;
grant execute on function public.huayu_launch_publish(uuid,text) to authenticated;
revoke all on schema huayu_launch,huayu_suite from public,anon,authenticated;
revoke all on all tables in schema huayu_launch,huayu_suite from public,anon,authenticated;
