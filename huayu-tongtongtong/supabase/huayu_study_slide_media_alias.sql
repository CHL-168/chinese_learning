-- Additive migration: share immutable slide images with self-study without
-- copying bytes or making the slide bucket public. Apply after
-- huayu_slide_image_storage.sql and huayu_activity_media_storage.sql.
-- Existing registry IDs, releases, learner submissions and policies remain.
begin;

alter table huayu_launch.activity_media_assets
 add column if not exists bucket text not null default 'huayu-activity-media';
do $guard$
begin
 if not exists(select 1 from pg_constraint where conrelid='huayu_launch.activity_media_assets'::regclass and conname='huayu_activity_media_bucket_kind') then
  alter table huayu_launch.activity_media_assets add constraint huayu_activity_media_bucket_kind
   check(bucket='huayu-activity-media' or (bucket='huayu-slide-scenes' and kind='image' and mime in ('image/jpeg','image/png','image/webp')));
 end if;
end
$guard$;

-- The same grant model checks current link, membership and exam cursor on
-- every storage GET. Bucket is part of the authorization, not merely the path.
create or replace function huayu_launch.activity_media_grant_readable(p text,p_bucket text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(
  select 1 from huayu_launch.activity_media_assets a
  join huayu_launch.activity_media_grants g on g.asset=a.id and g.learner=auth.uid() and g.until_at>now()
  join huayu_launch.links l on l.id=g.link and l.owner=a.owner and not l.closed and l.expires>now()
  where a.path=p and a.bucket=p_bucket
   and (huayu_launch.entry(huayu_launch.activity_media_canonical_token(l.id),auth.uid())).id=l.id
   and (l.kind='study' and g.work_id is null
     or l.kind='exam' and exists(
      select 1 from huayu_launch.work w join huayu_launch.exam_forward_state x on x.work_id=w.id
      where w.id=g.work_id and w.link=l.id and w.student=auth.uid() and not w.done and x.next_index=g.q_index
     ))
 );
$$;
revoke all on function huayu_launch.activity_media_grant_readable(text,text) from public,anon,authenticated;

create or replace function huayu_launch.activity_media_readable(p text)
returns boolean language sql stable security definer set search_path='' as $$
 select huayu_launch.activity_media_teacher_path(p) or huayu_launch.activity_media_grant_readable(p,'huayu-activity-media');
$$;

-- Register an existing image as an activity asset by its original UUID and
-- path. No caller-supplied path, owner, mime or bucket are accepted.
create or replace function public.huayu_launch_activity_media_link_slide(p_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); asset huayu_launch.slide_image_assets;
 obj storage.objects; registered huayu_launch.activity_media_assets;
 v_mime text;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
  raise exception 'Teacher only' using errcode='42501';
 end if;
 select * into asset from huayu_launch.slide_image_assets where id=p_id and owner=me;
 if not found then raise exception 'Slide image unavailable' using errcode='42501';end if;
 select * into obj from storage.objects where bucket_id='huayu-slide-scenes' and name=asset.path;
 if not found or coalesce((obj.metadata->>'size') !~ '^[1-9][0-9]{0,6}$',true) then
  raise exception 'Slide image not stored' using errcode='22023';end if;
 v_mime:=obj.metadata->>'mimetype';
 if (obj.metadata->>'size')::int not between 16 and 1048576 or not coalesce(
     case split_part(asset.path,'.',2) when 'jpg' then v_mime='image/jpeg' when 'png' then v_mime='image/png' when 'webp' then v_mime='image/webp' end,false)
    or asset.path<>me::text||'/'||p_id::text||'.'||split_part(asset.path,'.',2) then
  raise exception 'Slide media type or path unavailable' using errcode='22023';end if;
 insert into huayu_launch.activity_media_assets(id,owner,path,kind,mime,bucket)
 values(p_id,me,asset.path,'image',v_mime,'huayu-slide-scenes') on conflict(id) do nothing;
 select * into registered from huayu_launch.activity_media_assets a
 where a.id=p_id and a.owner=me and a.path=asset.path and a.bucket='huayu-slide-scenes' and a.kind='image' and a.mime=v_mime;
 if not found then raise exception 'Image identifier unavailable' using errcode='42501';end if;
 return jsonb_build_object('ok',true,'id',registered.id,'bucket',registered.bucket);
end
$$;
revoke all on function public.huayu_launch_activity_media_link_slide(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_activity_media_link_slide(uuid) to authenticated;

-- Modify only exact, known anchors in the deployed functions. A different
-- release must be checked and reconciled explicitly, not silently overwritten.
do $migration$
declare src text; next text;
begin
 src:=pg_get_functiondef('huayu_launch.slide_image_can_download(text)'::regprocedure);
 if position($a$huayu_launch.activity_media_grant_readable(p_path,'huayu-slide-scenes')$a$ in src)=0 then
  next:=replace(src,$a$coalesce(huayu_launch.slide_image_can_upload(p_path),false) or exists ($a$,
   $a$coalesce(huayu_launch.slide_image_can_upload(p_path),false) or huayu_launch.activity_media_grant_readable(p_path,'huayu-slide-scenes') or exists ($a$);
  if next=src then raise exception 'Current slide read policy did not match media alias anchor';end if;
  execute next;
 end if;
 src:=pg_get_functiondef('huayu_launch.activity_media_owned(uuid,jsonb,text,integer,boolean)'::regprocedure);
 if position($a$o.bucket_id=a.bucket and o.name=a.path$a$ in src)=0 then
  next:=replace(src,$a$o.bucket_id='huayu-activity-media' and o.name=a.path$a$,$a$o.bucket_id=a.bucket and o.name=a.path$a$);
  if next=src then raise exception 'Current ownership rule did not match media alias anchor';end if;
  execute next;
 end if;
 src:=pg_get_functiondef('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)'::regprocedure);
 if position($a$o.bucket_id=z.bucket and o.name=z.path$a$ in src)=0 then
  -- Keep registration specific to uploads in the old bucket; only the new
  -- link RPC can register an alias. Resolve/grant reads may use both buckets.
  next:=replace(src,$a$z.id=p_id and z.owner=me and z.path=p_path;$a$,$a$z.id=p_id and z.owner=me and z.path=p_path and z.bucket='huayu-activity-media';$a$);
  if next=src then raise exception 'Current media registration did not match media alias anchor';end if;
  src:=next;
  next:=replace(src,$a$o.bucket_id='huayu-activity-media' and o.name=z.path$a$,$a$o.bucket_id=z.bucket and o.name=z.path$a$);
  if next=src then raise exception 'Current media resolve did not match media alias anchor';end if;
  src:=next;
  next:=replace(src,$a$jsonb_build_object('id',z.id,'path',z.path)$a$,$a$jsonb_build_object('id',z.id,'path',z.path)||case when z.bucket='huayu-activity-media' then '{}'::jsonb else jsonb_build_object('bucket',z.bucket) end$a$);
  if next=src then raise exception 'Current media resolve response did not match media alias anchor';end if;
  execute next;
 end if;
end
$migration$;
notify pgrst,'reload schema';
commit;
