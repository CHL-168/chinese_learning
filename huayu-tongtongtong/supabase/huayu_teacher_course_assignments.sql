begin;
create table if not exists huayu_launch.teacher_course_assignments(
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references auth.users(id) on delete cascade,
 material uuid not null references huayu_launch.teacher_material_library(id),
 class uuid not null references huayu_launch.history_classes(id) on delete cascade,
 created_at timestamptz not null default now(), archived_at timestamptz
);
alter table huayu_launch.teacher_course_assignments enable row level security;
revoke all on huayu_launch.teacher_course_assignments from public,anon,authenticated;
create unique index if not exists teacher_course_assignment_live_idx on huayu_launch.teacher_course_assignments(owner,material,class) where archived_at is null;
create or replace function public.huayu_launch_course_assignments(p_action text,p_id uuid default null,p_material uuid default null,p_class uuid default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid(); result jsonb; assignment_id uuid;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
   raise exception 'Teacher authorization required' using errcode='42501';
 end if;
 if p_action='list' then
  select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'material',m.id,'title',m.title,'class',a.class,'archivedMaterial',m.archived_at is not null) order by a.created_at desc),'[]'::jsonb)
   into result from huayu_launch.teacher_course_assignments a
   join huayu_launch.teacher_material_library m on m.id=a.material and m.owner=me
   join huayu_launch.history_classes c on c.id=a.class and c.owner=me
   where a.owner=me and a.archived_at is null;
  return jsonb_build_object('items',result);
 elsif p_action='save' then
  if not exists(select 1 from huayu_launch.teacher_material_library where id=p_material and owner=me and archived_at is null)
    or not exists(select 1 from huayu_launch.history_classes where id=p_class and owner=me) then
    raise exception 'Class or material unavailable' using errcode='P0002';
  end if;
  insert into huayu_launch.teacher_course_assignments(owner,material,class) values(me,p_material,p_class)
   on conflict(owner,material,class) where archived_at is null do update set material=excluded.material
   returning id into assignment_id;
  return jsonb_build_object('id',assignment_id);
 elsif p_action='archive' then
  update huayu_launch.teacher_course_assignments set archived_at=now() where id=p_id and owner=me and archived_at is null returning id into assignment_id;
  if not found then raise exception 'Course assignment unavailable' using errcode='P0002';end if;
  return jsonb_build_object('id',assignment_id);
 end if;
 raise exception 'Unsupported assignment action' using errcode='22023';
end
$$;
revoke all on function public.huayu_launch_course_assignments(text,uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_course_assignments(text,uuid,uuid,uuid) to authenticated;
notify pgrst,'reload schema';
commit;