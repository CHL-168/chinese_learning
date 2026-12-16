begin;
create table if not exists huayu_launch.teacher_material_library(
 id uuid primary key default gen_random_uuid(), owner uuid not null references auth.users(id) on delete cascade,
 title text not null, material jsonb not null, created_at timestamptz not null default now(), archived_at timestamptz
);
alter table huayu_launch.teacher_material_library enable row level security;
revoke all on huayu_launch.teacher_material_library from public,anon,authenticated;
create index if not exists teacher_material_library_owner_idx on huayu_launch.teacher_material_library(owner,created_at desc) where archived_at is null;
create or replace function public.huayu_launch_material_library(p_action text,p_id uuid default null,p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
 me uuid:=auth.uid(); result jsonb; material_id uuid; name text:=btrim(p_data->>'title');
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
  raise exception 'Teacher authorization required' using errcode='42501';
 end if;
 if p_action='list' then
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'created',created_at) order by created_at desc),'[]'::jsonb) into result
   from (select id,title,created_at from huayu_launch.teacher_material_library where owner=me and archived_at is null order by created_at desc limit 200) recent;
  return jsonb_build_object('items',result);
 elsif p_action='read' then
  select material into result from huayu_launch.teacher_material_library where id=p_id and owner=me and archived_at is null;
  if not found then raise exception 'Material unavailable' using errcode='P0002';end if;
  return result;
 elsif p_action='archive' then
  update huayu_launch.teacher_material_library set archived_at=now() where id=p_id and owner=me and archived_at is null returning id into material_id;
  if not found then raise exception 'Material unavailable' using errcode='P0002';end if;
  return jsonb_build_object('id',material_id);
 elsif p_action='save' then
  if jsonb_typeof(p_data) is distinct from 'object' or name is null or length(name) not between 1 and 120
     or jsonb_typeof(p_data->'source') is distinct from 'string' or length(btrim(p_data->>'source')) not between 1 and 40000
     or octet_length(p_data::text)>400000 then
   raise exception 'Invalid material content' using errcode='22023';
  end if;
  p_data:=p_data-'legacyPackageIds';
  if p_id is null then
   perform pg_advisory_xact_lock(hashtextextended('huayu-material-library:'||me::text,0));
   if (select count(*) from huayu_launch.teacher_material_library where owner=me and archived_at is null)>=200 then
    raise exception 'Archive an older material before adding another' using errcode='22023';
   end if;
   insert into huayu_launch.teacher_material_library(owner,title,material) values(me,name,p_data) returning id into material_id;
  else
   update huayu_launch.teacher_material_library set title=name,material=p_data || case when material ? 'legacyPackageIds' then jsonb_build_object('legacyPackageIds',material->'legacyPackageIds') else '{}'::jsonb end where id=p_id and owner=me and archived_at is null returning id into material_id;
   if not found then raise exception 'Material unavailable' using errcode='P0002';end if;
  end if;
  return jsonb_build_object('id',material_id);
 end if;
 raise exception 'Unsupported material action' using errcode='22023';
end
$$;
revoke all on function public.huayu_launch_material_library(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_material_library(text,uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
