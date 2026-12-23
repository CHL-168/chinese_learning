-- Draft migration: authenticated learner course index only. Apply after
-- fixed_accounts, class_publish, teacher_course_assignments and attempt_history.
-- No student/teacher records are created or rewritten. Existing entry() remains
-- the authority for every activity access. No table grants or RLS changes.
begin;
set local lock_timeout='3s';

-- Independent approval's snapshot allowlist strips materialLibraryId. Preserve
-- future explicit unit association separately, without modifying frozen docs.
create table if not exists huayu_launch.course_unit_material(
 unit uuid primary key references huayu_launch.units(id) on delete cascade,
 material uuid not null references huayu_launch.teacher_material_library(id),
 owner uuid not null
);
alter table huayu_launch.course_unit_material enable row level security;
revoke all on huayu_launch.course_unit_material from public,anon,authenticated;
create or replace function public.huayu_launch_course_register_material(p_unit uuid,p_material uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); retained uuid;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
  raise exception 'Teacher authorization required' using errcode='42501';
 end if;
 if not exists(select 1 from huayu_launch.units u
  join huayu_launch.teacher_material_library m on m.id=p_material and m.owner=me
  where u.id=p_unit and u.owner=me and nullif(u.data->>'source','') is not null
   and u.data->>'source'=m.material->>'source')
 then raise exception 'Approved source and material not matched' using errcode='42501';end if;
 insert into huayu_launch.course_unit_material(unit,material,owner)
 values(p_unit,p_material,me) on conflict(unit) do nothing;
 select x.material into retained from huayu_launch.course_unit_material x where x.unit=p_unit and x.owner=me;
 if retained is distinct from p_material then raise exception 'Existing unit relation preserved' using errcode='PT409';end if;
 return jsonb_build_object('unit',p_unit,'material',retained);
end $$;
revoke all on function public.huayu_launch_course_register_material(uuid,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_course_register_material(uuid,uuid) to authenticated;

create or replace function huayu_launch.course_home_membership()
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null
 and coalesce((auth.jwt()->'amr') @> '[{"method":"password"}]'::jsonb,false)
 and not coalesce(huayu_suite.is_teacher(auth.uid()),false)
 and exists(select 1
  from huayu_fixed.identity f join huayu_launch.learners a on a.id=f.student and a.enabled
  join huayu_launch.seat_roster r on r.student=a.id
  join huayu_launch.history_classes c on c.id=r.class and c.owner=a.owner
  where f.student=auth.uid());
$$;
revoke all on function huayu_launch.course_home_membership() from public,anon,authenticated;

-- Tokens are read only on the server and only for the caller's exact class.
-- Legacy class invitations can qualify if entry() independently admits this
-- fixed learner. Never issue or rotate a token and never relax expiry/closure.
create or replace function huayu_launch.course_home_entry(p_link uuid)
returns text language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); t text;
begin
 if not huayu_launch.course_home_membership() then return null;end if;
 for t in
  select distinct m.token
  from huayu_launch.links l
  join huayu_launch.units u on u.id=l.unit and u.owner=l.owner
  join huayu_launch.history_link_classes h on h.link=l.id
  join huayu_launch.history_classes c on c.id=h.class and c.owner=l.owner
  join huayu_launch.seat_roster r on r.class=c.id and r.student=me
  join huayu_launch.learners a on a.id=r.student and a.owner=l.owner and a.enabled
  cross join lateral (
   select z.token from huayu_fixed.alias z where z.link=l.id and z.class=c.id
    union
   select z.token from huayu_launch.class_invite_tokens z where z.link=l.id
  ) m
  where l.id=p_link and l.kind in ('study','exam') and l.closed is false and l.expires>now()
   and jsonb_typeof(u.data->l.kind)='array' and u.data->l.kind->0 is not null
 loop
   if (huayu_launch.entry(t,me)).id=p_link then return t;end if;
 end loop;
 return null;
end $$;
revoke all on function huayu_launch.course_home_entry(uuid) from public,anon,authenticated;

create or replace function public.huayu_launch_course_home()
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); rows jsonb;
begin
 if not huayu_launch.course_home_membership() then
  raise exception 'Fixed student password login required' using errcode='42501';
 end if;
 -- A teacher's assignment/catalog is NOT a release. Only list existing,
 -- active, independently authorized links. A teacher may remove a catalog
 -- arrangement without closing a previously issued activity.
 with visible as materialized (
  select l.id link,l.kind,l.unit,u.title,c.id class_id,c.label class_label,r.seat,
   coalesce(m.id::text,'unit:'||u.id::text) material_id,
   coalesce(m.title,u.title) material_title,
   coalesce(t.created_at,u.created) sort_at
  from huayu_launch.links l
  join huayu_launch.units u on u.id=l.unit and u.owner=l.owner
  join huayu_launch.history_link_classes h on h.link=l.id
  join huayu_launch.history_classes c on c.id=h.class and c.owner=l.owner
  join huayu_launch.seat_roster r on r.class=c.id and r.student=me
  join huayu_launch.learners a on a.id=r.student and a.enabled and a.owner=l.owner
  left join huayu_launch.course_unit_material mapped on mapped.unit=u.id and mapped.owner=l.owner
  left join lateral (
   select x.id,x.title from huayu_launch.teacher_material_library x
   where x.owner=l.owner and (x.id=mapped.material or x.id::text=u.data->>'materialLibraryId'
    or (nullif(u.data->>'materialLibraryId','') is null
       and jsonb_typeof(x.material->'legacyPackageIds')='array'
       and x.material->'legacyPackageIds' ? u.id::text))
   order by (x.id=mapped.material) desc nulls last,(x.id::text=u.data->>'materialLibraryId') desc nulls last,x.created_at desc,x.id
   limit 1
  ) m on true
  left join huayu_launch.teacher_course_assignments t on t.owner=l.owner and t.class=c.id
   and t.material=m.id and t.archived_at is null
  where l.kind in ('study','exam') and l.closed is false and l.expires>now()
   and huayu_launch.course_home_entry(l.id) is not null
 )
 select coalesce(jsonb_agg(jsonb_build_object(
  'link',v.link,'kind',v.kind,'unit',v.unit,'title',v.title,
  'classId',v.class_id,'classLabel',v.class_label,'seat',v.seat,
  'materialId',v.material_id,'materialTitle',v.material_title,
  'order',v.sort_at,
  'progress',case when w.id is null then 'not_started' when w.done then 'done' else 'ongoing' end,
  'latestAttempt',w.attempt_no,'completedAttempts',coalesce(n.completed,0),
  'attempts',coalesce(n.total,0)
 ) order by v.class_label,v.class_id,v.sort_at,v.material_id,v.kind,v.link),'[]'::jsonb)
 into rows from visible v
 left join lateral (select x.id,x.done,x.attempt_no from huayu_launch.work x
   where x.link=v.link and x.student=me order by x.attempt_no desc limit 1) w on true
 left join lateral (select count(*) total,count(*) filter(where x.done) completed
   from huayu_launch.work x where x.link=v.link and x.student=me) n on true;
 return jsonb_build_object('items',rows);
end $$;
revoke all on function public.huayu_launch_course_home() from public,anon,authenticated;
grant execute on function public.huayu_launch_course_home() to authenticated;

-- Only a single token, authorized at request time again; no bulk token list.
-- The browser still calls the existing open() endpoint for full payload.
create or replace function public.huayu_launch_course_open(p_link uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare t text;
begin
 t:=huayu_launch.course_home_entry(p_link);
 if t is null then raise exception 'Course activity not available' using errcode='42501';end if;
 return jsonb_build_object('id',p_link,'token',t);
end $$;
revoke all on function public.huayu_launch_course_open(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_course_open(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
