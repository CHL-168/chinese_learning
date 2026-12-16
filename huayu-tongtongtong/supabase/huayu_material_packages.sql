-- Read approved units only. One row with version metadata per linked package;
-- optional exact pair reads the body without touching private author drafts.
begin;
create or replace function public.huayu_launch_material_packages(p_material uuid default null, p_unit uuid default null)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid(); result jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception 'Teacher authorization required' using errcode='42501';end if;
 if (p_material is null)<>(p_unit is null) then raise exception 'Select a package and material together';end if;
 with linked as (
  select m.id material_id,u.id,u.created,u.title,u.data
  from huayu_launch.units u join huayu_launch.teacher_material_library m
   on m.owner=u.owner and m.owner=me and m.archived_at is null
   and (u.data->>'materialLibraryId'=m.id::text or
     (nullif(u.data->>'materialLibraryId','') is null and jsonb_typeof(m.material->'legacyPackageIds')='array' and (m.material->'legacyPackageIds') ? u.id::text))
  where u.owner=me and (p_unit is null or (u.id=p_unit and m.id=p_material))
   and not (u.data ? 'snapshotKind')
   and not exists (select 1 from huayu_launch.lesson_snapshots x where x.unit=u.id)
   and jsonb_typeof(u.data->'slides')='array' and u.data->'slides'->0 is not null
   and jsonb_typeof(u.data->'study')='array' and u.data->'study'->0 is not null
   and jsonb_typeof(u.data->'exam')='array' and u.data->'exam'->0 is not null
 )
 select case when p_unit is null then coalesce(jsonb_agg(jsonb_build_object(
 'materialId',material_id,'id',id,'created',created,'title',title,
 'slides',jsonb_array_length(data->'slides'),'study',jsonb_array_length(data->'study'),'exam',jsonb_array_length(data->'exam')
 ) order by created desc,id) filter(where p_unit is null),'[]'::jsonb)
 else (select data from linked limit 1) end into result from linked;
 if result is null then raise exception 'Package unavailable' using errcode='P0002';end if;
 return result;
end $$;
revoke all on function public.huayu_launch_material_packages(uuid,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_material_packages(uuid,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
