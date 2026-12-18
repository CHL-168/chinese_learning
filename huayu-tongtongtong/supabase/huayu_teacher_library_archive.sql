-- Additive, reversible teacher library operations. No deletion of course, material, links, or work.
begin;
create table if not exists huayu_launch.teacher_archived_versions (
  unit uuid primary key references huayu_launch.units(id) on delete cascade,
  archived_at timestamptz not null default now()
);
alter table huayu_launch.teacher_archived_versions enable row level security;
revoke all on huayu_launch.teacher_archived_versions from public,anon,authenticated;
create or replace function public.huayu_launch_library_archive(p_kind text,p_action text,p_id uuid default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $f$
declare me uuid:=auth.uid(); out_items jsonb; all_ids jsonb; saved_arrangement huayu_launch.teacher_course_assignments;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception 'Teacher authorization required' using errcode='42501'; end if;
 if p_kind='version' then
  if p_action='list' then
   select coalesce(jsonb_agg(u.id),'[]'::jsonb) into all_ids
    from huayu_launch.teacher_archived_versions r join huayu_launch.units u on u.id=r.unit and u.owner=me;
   select coalesce(jsonb_agg(to_jsonb(x) order by x.archived desc,x.id),'[]'::jsonb) into out_items from (
    select u.id,u.title,u.created,r.archived_at archived, coalesce(s.kind,u.data->>'snapshotKind') kind
    from huayu_launch.teacher_archived_versions r join huayu_launch.units u on u.id=r.unit and u.owner=me
    left join huayu_launch.lesson_snapshots s on s.unit=u.id
    order by r.archived_at desc,u.id limit 200
   ) x;
   return jsonb_build_object('items',out_items,'ids',all_ids);
  elsif p_action in ('archive','restore') then
   if not exists(select 1 from huayu_launch.units u where u.id=p_id and u.owner=me)
    then raise exception 'Course version not available' using errcode='42501';end if;
   perform pg_advisory_xact_lock(hashtextextended('huayu-archive-version:'||p_id::text,0));
   if p_action='archive' then
    insert into huayu_launch.teacher_archived_versions(unit) values(p_id) on conflict(unit) do nothing;
   else
    delete from huayu_launch.teacher_archived_versions r where r.unit=p_id;
   end if;
   return jsonb_build_object('id',p_id,'archived',p_action='archive');
  end if;
 elsif p_kind='material' then
  if p_action='list' then
   select coalesce(jsonb_agg(to_jsonb(x) order by x.archived desc,x.id),'[]'::jsonb) into out_items from (
    select m.id,m.title,m.created_at created,m.archived_at archived from huayu_launch.teacher_material_library m
    where m.owner=me and m.archived_at is not null order by m.archived_at desc,m.id limit 200
   ) x;
   return jsonb_build_object('items',out_items);
  elsif p_action='restore' then
   perform pg_advisory_xact_lock(hashtextextended('huayu-material-library:'||me::text,0));
   if not exists(select 1 from huayu_launch.teacher_material_library m where m.id=p_id and m.owner=me and m.archived_at is not null)
   then raise exception 'Material not available' using errcode='42501';end if;
   if (select count(*) from huayu_launch.teacher_material_library m where m.owner=me and m.archived_at is null)>=200
   then return jsonb_build_object('blocked','material_limit');end if;
   update huayu_launch.teacher_material_library m set archived_at=null where m.id=p_id and m.owner=me and m.archived_at is not null;
   return jsonb_build_object('id',p_id,'archived',false);
  end if;
 elsif p_kind='assignment' then
  if p_action='list' then
   select coalesce(jsonb_agg(to_jsonb(x) order by x.archived desc,x.id),'[]'::jsonb) into out_items from (
    select a.id,a.material,a.class,m.title,c.label class_label,a.archived_at archived,m.archived_at is not null material_archived
     from huayu_launch.teacher_course_assignments a
     join huayu_launch.teacher_material_library m on m.id=a.material and m.owner=me
     join huayu_launch.history_classes c on c.id=a.class and c.owner=me
     where a.owner=me and a.archived_at is not null order by a.archived_at desc,a.id limit 200
   ) x;
   return jsonb_build_object('items',out_items);
  elsif p_action='restore' then
   select ar.* into saved_arrangement from huayu_launch.teacher_course_assignments ar
    join huayu_launch.teacher_material_library m on m.id=ar.material and m.owner=me
    join huayu_launch.history_classes c on c.id=ar.class and c.owner=me
    where ar.id=p_id and ar.owner=me and ar.archived_at is not null for update of ar;
   if saved_arrangement.id is null then raise exception 'Class arrangement not available' using errcode='42501'; end if;
   if exists(select 1 from huayu_launch.teacher_material_library m where m.id=saved_arrangement.material and m.owner=me and m.archived_at is not null)
   then return jsonb_build_object('blocked','material_archived');end if;
   begin
    update huayu_launch.teacher_course_assignments ar set archived_at=null where ar.id=p_id and ar.owner=me;
   exception when unique_violation then return jsonb_build_object('blocked','duplicate_assignment');
   end;
   return jsonb_build_object('id',p_id,'archived',false);
  end if;
 end if;
 raise exception 'Unsupported archive action' using errcode='22023';
end
$f$;
revoke all on function public.huayu_launch_library_archive(text,text,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_library_archive(text,text,uuid) to authenticated;

-- Only new ordinary links are blocked. Existing-link readback, re-entry and close remain valid.
create or replace function huayu_launch.reject_archived_unit_link()
returns trigger language plpgsql security definer set search_path=pg_catalog as $f$
begin
 perform pg_advisory_xact_lock(hashtextextended('huayu-archive-version:'||new.unit::text,0));
 if exists(select 1 from huayu_launch.teacher_archived_versions r where r.unit=new.unit)
 then raise exception '此課程版本已封存。請先從課程庫恢復，再新增活動入口。' using errcode='55000'; end if;
 return new;
end
$f$;
revoke all on function huayu_launch.reject_archived_unit_link() from public,anon,authenticated;
drop trigger if exists huayu_no_new_link_for_archived_version on huayu_launch.links;
create trigger huayu_no_new_link_for_archived_version before insert on huayu_launch.links
for each row execute function huayu_launch.reject_archived_unit_link();
commit;
notify pgrst,'reload schema';
