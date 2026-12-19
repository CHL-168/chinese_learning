-- Read-only status catalogue for the three independently approved material outputs.
begin;
create or replace function public.huayu_launch_material_readiness()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare me uuid:=auth.uid(); result jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
    raise exception '需要教師權限。' using errcode='42501';
 end if;
 with materials as materialized (
   select id,title,material,created_at,archived_at,
     nullif(regexp_replace(btrim(material->>'source'), '[[:space:]]+', '', 'g'),'') as source_key
   from huayu_launch.teacher_material_library where owner=me
 ), versions as (
   select u.id,u.title,u.created,u.data,
     coalesce(s.kind,u.data->>'snapshotKind','unit') as scope
   from huayu_launch.units u left join huayu_launch.lesson_snapshots s on s.unit=u.id and s.owner=me
   where u.owner=me and not exists(select 1 from huayu_launch.teacher_archived_versions a where a.unit=u.id)
     and not exists(select 1 from materials a where a.archived_at is not null and
       (u.data->>'materialLibraryId'=a.id::text or coalesce((a.material->'legacyPackageIds') ? u.id::text,false)))
   order by u.created desc,u.id limit 250
 ), entries as (
   select id,title,created as changed,data,scope,null::integer as revision,null::integer as step,null::uuid as active from versions
   union all
   select d.id,d.title,d.updated_at,d.snapshot->'unit','draft',d.revision,d.step::integer,v.id
   from huayu_launch.teacher_prep_drafts d left join versions v on v.id::text=d.snapshot->>'active'
   where d.owner=me
 ), normalized as (
   select e.*,nullif(regexp_replace(btrim(e.data->>'source'),'[[:space:]]+','','g'),'') as source_key,
     case when jsonb_typeof(e.data->'slides')='array' then jsonb_array_length(e.data->'slides') else 0 end as slides,
     case when jsonb_typeof(e.data->'study')='array' then jsonb_array_length(e.data->'study') else 0 end as study,
     case when jsonb_typeof(e.data->'exam')='array' then jsonb_array_length(e.data->'exam') else 0 end as exam
   from entries e
 ), direct as (
   select e.*, m.id as material_id
   from normalized e left join lateral (
    select a.id from materials a where a.archived_at is null and (
      a.id::text=e.data->>'materialLibraryId' or coalesce((a.material->'legacyPackageIds') ? e.id::text,false)
      or (length(e.source_key)>=30 and a.source_key=e.source_key))
    order by case when a.id::text=e.data->>'materialLibraryId' then 0
                  when coalesce((a.material->'legacyPackageIds') ? e.id::text,false) then 1 else 2 end,
     a.created_at desc,a.id limit 1
   ) m on true
 ), labeled as (
   select e.*, coalesce(e.material_id,v.material_id) as linked_material,
    case when length(e.source_key)>=30 then 'source:'||md5(e.source_key)
         when e.active is not null then 'version:'||e.active::text
         else 'version:'||e.id::text end as standalone_key
   from direct e left join direct v on v.id=e.active and v.scope<>'draft'
 )
 select coalesce(jsonb_agg(jsonb_build_object(
   'id',id,'title',title,'changed',changed,'scope',scope,'materialId',linked_material,
   'groupKey',coalesce(linked_material::text,standalone_key),'level',data->>'level','revision',revision,'step',step,
   'slides',case when scope in ('unit','draft') then slides else 0 end,
   'study',case when scope in ('unit','study','draft') then study else 0 end,
   'exam',case when scope in ('unit','exam','draft') and (scope='draft' or (coalesce(data->>'examPaper','lesson')='lesson' and exam<=12))
               then exam else 0 end) order by changed desc,id),'[]'::jsonb) into result
 from labeled where scope in ('unit','study','exam','draft') and (scope='draft' or slides+study+exam>0);
 return result;
end $$;
revoke all on function public.huayu_launch_material_readiness() from public,anon,authenticated;
grant execute on function public.huayu_launch_material_readiness() to authenticated;
do $smoke$ begin
 if has_function_privilege('anon','public.huayu_launch_material_readiness()','EXECUTE') then
  raise exception 'Anonymous must not access material readiness';
 end if;
end $smoke$;
notify pgrst,'reload schema';
commit;
