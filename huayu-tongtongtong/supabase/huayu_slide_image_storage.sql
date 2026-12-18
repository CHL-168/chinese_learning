-- Additive private Storage for immutable classroom slide images.
-- Apply after huayu_slide_scene_readiness.sql and huayu_prep_drafts.sql.
begin;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('huayu-slide-scenes','huayu-slide-scenes',false,1048576,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
do $$
begin
 if not exists(select 1 from storage.buckets b where b.id='huayu-slide-scenes' and not b.public
   and b.file_size_limit=1048576 and b.allowed_mime_types=array['image/jpeg','image/png','image/webp']) then
   raise exception 'Existing slide image bucket settings do not match the required private configuration';
 end if;
end
$$;

create table if not exists huayu_launch.slide_image_assets(
 id uuid primary key,
 owner uuid not null references auth.users(id) on delete cascade,
 path text not null unique check(path=owner::text||'/'||id::text||'.'||split_part(path,'.',2)
   and split_part(path,'.',2) in ('jpg','png','webp')),
 material_id uuid references huayu_launch.teacher_material_library(id) on delete set null,
 draft_id uuid references huayu_launch.teacher_prep_drafts(id) on delete set null,
 created_at timestamptz not null default now()
);
alter table huayu_launch.slide_image_assets enable row level security;
revoke all on huayu_launch.slide_image_assets from public,anon,authenticated;
create index if not exists huayu_slide_image_assets_owner_created on huayu_launch.slide_image_assets(owner,created_at desc);
create index if not exists huayu_active_slide_share_by_class on huayu_launch.class_question_shares(class,expires) where not closed;

-- Authenticated teachers may insert fresh file versions only under their own UID.
create or replace function huayu_launch.slide_image_can_upload(p_path text)
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.uid() is not null and huayu_suite.is_teacher(auth.uid()) and
 p_path ~ ('^'||auth.uid()::text||'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'),false);
$$;
revoke all on function huayu_launch.slide_image_can_upload(text) from public,anon,authenticated;
grant execute on function huayu_launch.slide_image_can_upload(text) to anon,authenticated;

-- Reads are never public, even if another bucket has an overly broad permissive policy.
-- Only authenticated download/info may use SELECT (not listing or signing).
-- A learner may only download a registered asset used in an approved deck currently
-- shared with a roster they belong to. Resolve requires the exact class share token.
create or replace function huayu_launch.slide_image_can_download(p_path text)
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(huayu_launch.slide_image_can_upload(p_path),false) or exists (
  select 1 from huayu_launch.slide_image_assets a
  join huayu_launch.learners l on l.id=auth.uid() and l.owner=a.owner and l.enabled
  join huayu_launch.seat_roster r on r.student=l.id
  join huayu_launch.history_classes c on c.id=r.class and c.owner=a.owner
  join huayu_launch.class_question_shares z on z.class=c.id and z.owner=a.owner and not z.closed and z.expires>now()
  join huayu_launch.units u on u.id=z.unit and u.owner=a.owner
  where a.path=p_path and huayu_suite.is_teacher(a.owner)
   and (u.data->'slides') @> jsonb_build_array(jsonb_build_object('imageId',a.id))
 );
$$;
revoke all on function huayu_launch.slide_image_can_download(text) from public,anon,authenticated;
grant execute on function huayu_launch.slide_image_can_download(text) to anon,authenticated;

drop policy if exists huayu_slide_images_insert_guard on storage.objects;
create policy huayu_slide_images_insert_guard on storage.objects as restrictive for insert to public
 with check(bucket_id is distinct from 'huayu-slide-scenes' or (storage.allow_only_operation('object.upload') and huayu_launch.slide_image_can_upload(name)));
drop policy if exists huayu_slide_images_insert on storage.objects;
create policy huayu_slide_images_insert on storage.objects for insert to authenticated
 with check(bucket_id='huayu-slide-scenes' and storage.allow_only_operation('object.upload') and huayu_launch.slide_image_can_upload(name));
drop policy if exists huayu_slide_images_select_guard on storage.objects;
create policy huayu_slide_images_select_guard on storage.objects as restrictive for select to public
 using(bucket_id is distinct from 'huayu-slide-scenes' or (storage.allow_any_operation(array['object.get_authenticated','object.get_authenticated_info']) and huayu_launch.slide_image_can_download(name)));
drop policy if exists huayu_slide_images_select on storage.objects;
create policy huayu_slide_images_select on storage.objects for select to authenticated
 using(bucket_id='huayu-slide-scenes' and storage.allow_any_operation(array['object.get_authenticated','object.get_authenticated_info']) and huayu_launch.slide_image_can_download(name));
drop policy if exists huayu_slide_images_update_guard on storage.objects;
create policy huayu_slide_images_update_guard on storage.objects as restrictive for update to public
 using(bucket_id is distinct from 'huayu-slide-scenes') with check(bucket_id is distinct from 'huayu-slide-scenes');
drop policy if exists huayu_slide_images_delete_guard on storage.objects;
create policy huayu_slide_images_delete_guard on storage.objects as restrictive for delete to public
 using(bucket_id is distinct from 'huayu-slide-scenes');

create or replace function public.huayu_launch_slide_image_storage_status()
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('ok',true,'bucket','huayu-slide-scenes','maxImageBytes',1048576,'maxDraftBytes',16000000)
 where huayu_suite.is_teacher(auth.uid())
  and exists(select 1 from storage.buckets b where b.id='huayu-slide-scenes' and not b.public);
$$;
revoke all on function public.huayu_launch_slide_image_storage_status() from public,anon,authenticated;
grant execute on function public.huayu_launch_slide_image_storage_status() to authenticated;

create or replace function public.huayu_launch_slide_image_asset(
 p_action text,p_id uuid default null,p_path text default null,p_ids uuid[] default null,p_token text default null,
 p_material uuid default null,p_draft uuid default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); own uuid; doc jsonb; teacher boolean:=coalesce(huayu_suite.is_teacher(me),false);
 obj storage.objects; asset huayu_launch.slide_image_assets; assets jsonb;
begin
 if me is null then raise exception 'Sign in required' using errcode='42501';end if;
 if p_action='resolve' then
  if coalesce(cardinality(p_ids),0) not between 1 and 150 then raise exception 'Invalid image list' using errcode='22023';end if;
  if p_token is null and teacher then own:=me;
  elsif not teacher and p_token ~ '^[a-f0-9]{64}$' then
   select z.owner,u.data->'slides' into own,doc
   from huayu_launch.class_question_shares z
   join huayu_launch.history_classes c on c.id=z.class and c.owner=z.owner
   join huayu_launch.seat_roster rr on rr.class=c.id and rr.student=me
   join huayu_launch.learners l on l.id=me and l.owner=z.owner and l.enabled
   join huayu_launch.units u on u.id=z.unit and u.owner=z.owner
   where z.token_hash=sha256(convert_to(p_token,'UTF8')) and not z.closed and z.expires>now()
    and huayu_suite.is_teacher(z.owner);
  end if;
  if own is null then raise exception 'Image access unavailable' using errcode='42501';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'path',a.path)),'[]'::jsonb) into assets
   from huayu_launch.slide_image_assets a
   join storage.objects o on o.bucket_id='huayu-slide-scenes' and o.name=a.path
   where a.owner=own and a.id=any(p_ids)
     and (p_token is null or doc @> jsonb_build_array(jsonb_build_object('imageId',a.id)));
  return jsonb_build_object('ok',true,'assets',assets);
 end if;
 if not teacher or p_token is not null then raise exception 'Teacher only' using errcode='42501';end if;
 if p_material is not null and not exists(select 1 from huayu_launch.teacher_material_library where id=p_material and owner=me)
  then raise exception 'Material unavailable' using errcode='42501';end if;
 if p_draft is not null and not exists(select 1 from huayu_launch.teacher_prep_drafts where id=p_draft and owner=me)
  then raise exception 'Draft unavailable' using errcode='42501';end if;
 if p_action='register' then
  if p_id is null or not huayu_launch.slide_image_can_upload(p_path)
      or split_part(split_part(p_path,'/',2),'.',1)<>p_id::text then
   raise exception 'Invalid image identifier or path' using errcode='22023';
  end if;
  select * into obj from storage.objects where bucket_id='huayu-slide-scenes' and name=p_path;
  if not found
     or coalesce((obj.metadata->>'size') !~ '^[1-9][0-9]{0,6}$',true)
     or (obj.metadata->>'size')::integer not between 16 and 1048576
     or obj.metadata->>'mimetype' is distinct from (case split_part(p_path,'.',2) when 'jpg' then 'image/jpeg' when 'png' then 'image/png' when 'webp' then 'image/webp' end) then
   raise exception 'Uploaded image could not be verified' using errcode='22023';
  end if;
  insert into huayu_launch.slide_image_assets(id,owner,path,material_id,draft_id)
   values (p_id,me,p_path,p_material,p_draft) on conflict (id) do nothing;
  select * into asset from huayu_launch.slide_image_assets a where a.id=p_id and a.owner=me and a.path=p_path;
  if not found then raise exception 'Image identifier unavailable' using errcode='42501';end if;
  return jsonb_build_object('ok',true,'id',asset.id,'path',asset.path);
 elsif p_action='catalog' then
  with versions as materialized (
   select d.id,d.title,'draft' as kind,d.snapshot#>'{unit,slides}' as slides,d.snapshot#>>'{unit,materialLibraryId}' material
    from huayu_launch.teacher_prep_drafts d where d.owner=me
   union all select u.id,u.title,'approved',u.data->'slides',u.data->>'materialLibraryId'
    from huayu_launch.units u where u.owner=me
  ), use_rows as materialized (
   select v.id,v.title,v.kind,v.material,s.value->>'imageId' image_id,array_agg(s.n order by s.n) slides
   from versions v cross join lateral jsonb_array_elements(case when jsonb_typeof(v.slides)='array' then v.slides else '[]'::jsonb end) with ordinality s(value,n)
   where s.value ? 'imageId'
   group by v.id,v.title,v.kind,v.material,s.value->>'imageId'
  ), chosen as (
   select a.* from huayu_launch.slide_image_assets a where a.owner=me
    and (p_material is null or a.material_id=p_material or exists(select 1 from use_rows w where w.material=p_material::text and w.image_id=a.id::text))
    and (p_draft is null or a.draft_id=p_draft or exists(select 1 from use_rows w where w.kind='draft' and w.id=p_draft and w.image_id=a.id::text))
    order by a.created_at desc limit 500
  )
  select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'path',a.path,'materialId',a.material_id,'draftId',a.draft_id,'created',a.created_at,'uses',
   (select coalesce(jsonb_agg(jsonb_build_object('id',w.id,'title',w.title,'kind',w.kind,'slides',w.slides) order by w.kind,w.title,w.id),'[]'::jsonb)
    from use_rows w where w.image_id=a.id::text)) order by a.created_at desc),'[]'::jsonb)
  into assets from chosen a;
  return jsonb_build_object('ok',true,'assets',assets);
 end if;
 raise exception 'Unsupported image action' using errcode='22023';
end
$$;
revoke all on function public.huayu_launch_slide_image_asset(text,uuid,text,uuid[],text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_slide_image_asset(text,uuid,text,uuid[],text,uuid,uuid) to authenticated;

-- Applies to future create/update only; never rewrites approved historical JSON.
create or replace function huayu_launch.assert_owned_slide_images(me uuid,slides jsonb) returns void
language plpgsql stable security definer set search_path='' as $$
begin
 if jsonb_typeof(slides)='array' and exists(
  select 1 from jsonb_array_elements(slides) s where s ? 'imageId' and not exists(
   select 1 from huayu_launch.slide_image_assets a
   join storage.objects o on o.bucket_id='huayu-slide-scenes' and o.name=a.path
   where a.owner=me and a.id=case when s->>'imageId' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (s->>'imageId')::uuid end
   and not s ? 'image' -- do not store old inline and a reference together
  )
 ) then raise exception 'A slide image reference is missing or not owned by this teacher' using errcode='42501';end if;
end
$$;
revoke all on function huayu_launch.assert_owned_slide_images(uuid,jsonb) from public,anon,authenticated;
create or replace function huayu_launch.guard_owned_slide_images() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='units' then
  if tg_op='UPDATE' and old.owner=new.owner and (old.data->'slides') is not distinct from (new.data->'slides') then return new;end if;
  perform huayu_launch.assert_owned_slide_images(new.owner,new.data->'slides');
 else
  if tg_op='UPDATE' and old.owner=new.owner and (old.snapshot#>'{unit,slides}') is not distinct from (new.snapshot#>'{unit,slides}') then return new;end if;
  perform huayu_launch.assert_owned_slide_images(new.owner,new.snapshot#>'{unit,slides}');
 end if;
 return new;
end
$$;
revoke all on function huayu_launch.guard_owned_slide_images() from public,anon,authenticated;
drop trigger if exists huayu_owned_slide_images on huayu_launch.units;
create trigger huayu_owned_slide_images before insert or update of owner,data on huayu_launch.units
 for each row execute function huayu_launch.guard_owned_slide_images();
drop trigger if exists huayu_owned_slide_images on huayu_launch.teacher_prep_drafts;
create trigger huayu_owned_slide_images before insert or update of owner,snapshot on huayu_launch.teacher_prep_drafts
 for each row execute function huayu_launch.guard_owned_slide_images();

-- Keep earliest legacy data: URLs are never written into a slide, and a missing
-- object still makes its image-dependent question fail closed.
create or replace function huayu_launch.slide_scene_missing(s jsonb)
returns boolean language sql stable security definer set search_path='' as $fn$
 select coalesce(s->'sceneRequired'='true'::jsonb,false)
 and not ((coalesce(length(s->>'image'),0) between 25 and 549999
           and coalesce(s->>'image','') ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$')
  or exists(select 1 from huayu_launch.slide_image_assets a
   join storage.objects o on o.bucket_id='huayu-slide-scenes' and o.name=a.path
   where a.id=case when s->>'imageId' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (s->>'imageId')::uuid end));
$fn$;
revoke all on function huayu_launch.slide_scene_missing(jsonb) from public,anon,authenticated;


create or replace function huayu_launch.slide_shared_view(s jsonb) returns jsonb language sql stable set search_path=''
as $fn$
 select case when huayu_launch.slide_scene_missing(s) then pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
 'title',s->>'title','studentTitle',s->>'studentTitle','sceneRequired',true
 )) else pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
 'title',s->>'title','studentTitle',s->>'studentTitle','studentTask',s->>'studentTask',
 'sceneRequired',case when pg_catalog.jsonb_typeof(s->'sceneRequired')='boolean' then s->'sceneRequired' end,'image',s->>'image','imageId',s->>'imageId','alt',s->>'alt','voice',s->>'voice','hidePrompts',s->'hidePrompts',
 'lines',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('sp',l->>'sp','zh',l->>'zh','py',l->>'py','tr',l->>'tr','voice',l->>'voice') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'lines')='array' then s->'lines' else '[]'::jsonb end) with ordinality t(l,n) where n<=75),
 'vocab',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('w',case when pg_catalog.jsonb_typeof(v)='string' then v#>>'{}' else v->>'w' end,'py',v->>'py','tr',v->>'tr') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'vocab')='array' then s->'vocab' else '[]'::jsonb end) with ordinality t(v,n) where n<=75),
 'taskCard',huayu_launch.public_task_card(s->'taskCard'),
 'slideKeywordGloss',huayu_launch.public_slide_keyword_gloss(s),
 'questions',(select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('prompt',q->>'prompt','promptPy',q->>'promptPy','promptTr',q->>'promptTr','promptVoice',q->>'promptVoice') order by n),'[]'::jsonb)
  from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(s->'questions')='array' then s->'questions' else '[]'::jsonb end) with ordinality t(q,n) where n<=30)
 )) end;
$fn$;
revoke all on function huayu_launch.slide_shared_view(jsonb) from public,anon,authenticated;

notify pgrst, 'reload schema';
commit;
