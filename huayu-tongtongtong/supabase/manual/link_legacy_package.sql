-- ADMIN ONLY. Replace the two placeholders privately after verifying the intended pair.
-- Never commit populated IDs. No matching by title, no changes to already issued courses.
begin;
do $link$
declare
 mat uuid := '<MATERIAL_UUID>';
 course uuid := '<COURSE_UUID>';
begin
 update huayu_launch.teacher_material_library m
 set material=jsonb_set(m.material,'{legacyPackageIds}',
   case when coalesce(m.material->'legacyPackageIds','[]'::jsonb) ? course::text
        then m.material->'legacyPackageIds'
        else coalesce(m.material->'legacyPackageIds','[]'::jsonb)||jsonb_build_array(course) end)
 from huayu_launch.units u
 where m.id=mat and u.id=course and m.owner=u.owner and m.archived_at is null
 and jsonb_typeof(coalesce(m.material->'legacyPackageIds','[]'::jsonb))='array'
 and nullif(u.data->>'materialLibraryId','') is null
 and not (u.data ? 'snapshotKind')
 and not exists(select 1 from huayu_launch.lesson_snapshots x where x.unit=u.id)
 and jsonb_typeof(u.data->'slides')='array' and u.data->'slides'->0 is not null
 and jsonb_typeof(u.data->'study')='array' and u.data->'study'->0 is not null
 and jsonb_typeof(u.data->'exam')='array' and u.data->'exam'->0 is not null;
 if not found then raise exception 'No verified owner-matched complete legacy package';end if;
end
$link$;
commit;
