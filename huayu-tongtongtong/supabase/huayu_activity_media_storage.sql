-- Teacher-authored self-study and assessment images/audio only.
-- Apply after slide Storage, Study phase 2+ and Exam Forward + independent activity snapshots.
-- Does not modify historical work, learner recordings, feedback or previously approved versions.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('huayu-activity-media','huayu-activity-media',false,1048576,array['image/jpeg','image/png','image/webp','audio/mpeg','audio/webm','audio/mp4','audio/ogg','audio/wav','audio/x-wav'])
on conflict(id) do nothing;
do $$
begin
 if not exists(select 1 from storage.buckets b where b.id='huayu-activity-media' and not b.public
  and b.file_size_limit=1048576 and b.allowed_mime_types @> array['image/jpeg','image/png','image/webp','audio/mpeg','audio/webm','audio/mp4','audio/ogg','audio/wav','audio/x-wav']
  and cardinality(b.allowed_mime_types)=9) then raise exception 'Unexpected activity-media bucket configuration';end if;
end
$$;

create table if not exists huayu_launch.activity_media_assets(
 id uuid primary key,
 owner uuid not null references auth.users(id) on delete cascade,
 path text not null unique,
 kind text not null check(kind in ('audio','image')),
 mime text not null,
 created_at timestamptz not null default now()
);
create table if not exists huayu_launch.activity_media_grants(
 learner uuid not null references auth.users(id) on delete cascade,
 asset uuid not null references huayu_launch.activity_media_assets(id) on delete cascade,
 link uuid not null references huayu_launch.links(id) on delete cascade,
 work_id uuid references huayu_launch.work(id) on delete cascade,
 scope_id uuid generated always as (coalesce(work_id,'00000000-0000-0000-0000-000000000000'::uuid)) stored,
 q_index integer,
 until_at timestamptz not null,
 primary key(learner,asset,link,scope_id),
 check((work_id is null and q_index is null) or (work_id is not null and q_index between 0 and 11))
);
alter table huayu_launch.activity_media_assets enable row level security;
alter table huayu_launch.activity_media_grants enable row level security;
revoke all on huayu_launch.activity_media_assets,huayu_launch.activity_media_grants from public,anon,authenticated;
create index if not exists huayu_activity_media_grants_expiry on huayu_launch.activity_media_grants(until_at);

create or replace function huayu_launch.activity_media_teacher_path(p text)
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.uid() is not null and huayu_suite.is_teacher(auth.uid())
 and p ~ ('^'||auth.uid()::text||'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|mp3|webm|m4a|ogg|wav)$'),false);
$$;
-- Tokens are looked up in the already private class tables, not copied into grants.
create or replace function huayu_launch.activity_media_canonical_token(p_link uuid)
returns text language sql stable security definer set search_path='' as $$
 select t.token from (
  select token from huayu_launch.seat_activities where link=p_link
  union all
  select token from huayu_launch.class_invite_tokens where link=p_link
 ) t join huayu_launch.links l on l.id=p_link and l.hash=sha256(convert_to(t.token,'UTF8')) limit 1;
$$;
create or replace function huayu_launch.activity_media_readable(p text)
returns boolean language sql stable security definer set search_path='' as $$
 select huayu_launch.activity_media_teacher_path(p) or exists(
  select 1
  from huayu_launch.activity_media_assets a
  join huayu_launch.activity_media_grants g on g.asset=a.id and g.learner=auth.uid() and g.until_at>now()
  join huayu_launch.links l on l.id=g.link and l.owner=a.owner and not l.closed and l.expires>now()
  where a.path=p and (huayu_launch.entry(huayu_launch.activity_media_canonical_token(l.id),auth.uid())).id=l.id
   and (l.kind='study' and g.work_id is null
     or l.kind='exam' and exists(
      select 1 from huayu_launch.work w join huayu_launch.exam_forward_state x on x.work_id=w.id
      where w.id=g.work_id and w.link=l.id and w.student=auth.uid() and not w.done and x.next_index=g.q_index
     ))
 );
$$;
revoke all on function huayu_launch.activity_media_teacher_path(text),huayu_launch.activity_media_canonical_token(uuid),huayu_launch.activity_media_readable(text) from public,anon,authenticated;
grant execute on function huayu_launch.activity_media_teacher_path(text),huayu_launch.activity_media_readable(text) to anon,authenticated;

drop policy if exists huayu_activity_media_insert_guard on storage.objects;
create policy huayu_activity_media_insert_guard on storage.objects as restrictive for insert to public
 with check (bucket_id is distinct from 'huayu-activity-media' or (storage.allow_only_operation('object.upload') and huayu_launch.activity_media_teacher_path(name)));
drop policy if exists huayu_activity_media_insert on storage.objects;
create policy huayu_activity_media_insert on storage.objects for insert to authenticated
 with check (bucket_id='huayu-activity-media' and storage.allow_only_operation('object.upload') and huayu_launch.activity_media_teacher_path(name));
drop policy if exists huayu_activity_media_select_guard on storage.objects;
create policy huayu_activity_media_select_guard on storage.objects as restrictive for select to public
 using (bucket_id is distinct from 'huayu-activity-media' or (storage.allow_any_operation(array['object.get_authenticated','object.get_authenticated_info']) and huayu_launch.activity_media_readable(name)));
drop policy if exists huayu_activity_media_select on storage.objects;
create policy huayu_activity_media_select on storage.objects for select to authenticated
 using (bucket_id='huayu-activity-media' and storage.allow_any_operation(array['object.get_authenticated','object.get_authenticated_info']) and huayu_launch.activity_media_readable(name));
drop policy if exists huayu_activity_media_update_guard on storage.objects;
create policy huayu_activity_media_update_guard on storage.objects as restrictive for update to public
 using (bucket_id is distinct from 'huayu-activity-media') with check (bucket_id is distinct from 'huayu-activity-media');
drop policy if exists huayu_activity_media_delete_guard on storage.objects;
create policy huayu_activity_media_delete_guard on storage.objects as restrictive for delete to public
 using (bucket_id is distinct from 'huayu-activity-media');

create or replace function public.huayu_launch_activity_media_storage_status()
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('ok',true,'bucket','huayu-activity-media','maxAssetBytes',1048576)
 where huayu_suite.is_teacher(auth.uid()) and exists(select 1 from storage.buckets where id='huayu-activity-media' and not public);
$$;
revoke all on function public.huayu_launch_activity_media_storage_status() from public,anon,authenticated;
grant execute on function public.huayu_launch_activity_media_storage_status() to authenticated;

create or replace function huayu_launch.activity_media_uuid(r jsonb)
returns uuid language sql immutable set search_path='' as $$
 select case when jsonb_typeof(r)='string' and r#>>'{}' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (r#>>'{}')::uuid end;
$$;
create or replace function huayu_launch.activity_media_owned(p_owner uuid,r jsonb,p_kind text,p_max int,p_null boolean default false)
returns boolean language sql stable security definer set search_path='' as $$
 select case when jsonb_typeof(r)='array' and jsonb_array_length(r) between 1 and p_max then not exists(
  select 1 from jsonb_array_elements(r) j(ref)
  where not (p_null and j.ref='null'::jsonb) and not exists(
   select 1 from huayu_launch.activity_media_assets a join storage.objects o on o.bucket_id='huayu-activity-media' and o.name=a.path
   where a.id=huayu_launch.activity_media_uuid(j.ref) and a.owner=p_owner and a.kind=p_kind
  )
 ) else false end;
$$;
revoke all on function huayu_launch.activity_media_uuid(jsonb),huayu_launch.activity_media_owned(uuid,jsonb,text,integer,boolean) from public,anon,authenticated;

create or replace function huayu_launch.activity_media_slots(e_kind text,q jsonb,row_audio jsonb,p_line integer)
returns jsonb language sql immutable set search_path='' as $$
 select jsonb_strip_nulls(case e_kind
  when 'exam' then jsonb_build_object(
   'voiceId',case when q->>'type'='listening' then q->'voiceId' end,
   'imageId',q->'imageId','choiceImageIds',case when q->>'type' in ('reading','listening') then q->'choiceImageIds' end)
  when 'study' then jsonb_build_object(
   'imageId',q->'imageId','playlistIds',case when q#>'{media,enabled}'='true'::jsonb and q#>'{media,pending}' is distinct from 'true'::jsonb and q#>>'{media,source}'='study_playlist' then q#>'{media,playlistIds}' end,
   'referencePlaylistIds',case when left(btrim(coalesce(q->>'example','')),1200)<>'' and q#>>'{referenceVoice,base}'=left(btrim(q->>'example'),1200) then q#>'{referenceVoice,playlistIds}' end,
   'reader',case when row_audio is not null then jsonb_build_array(jsonb_build_object('index',p_line,'playlistIds',row_audio)) end)
  else '{}'::jsonb end);
$$;
revoke all on function huayu_launch.activity_media_slots(text,jsonb,jsonb,integer) from public,anon,authenticated;

create or replace function public.huayu_launch_activity_media_asset(
 p_action text,p_id uuid default null,p_path text default null,p_ids uuid[] default null,
 p_token text default null,p_work uuid default null,p_index integer default null,p_line integer default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); teacher boolean:=coalesce(huayu_suite.is_teacher(me),false);
 e huayu_launch.links; obj storage.objects; a huayu_launch.activity_media_assets;
 mime text; ext text; kind text; assets jsonb; media jsonb; doc jsonb; item jsonb; q_index integer;
begin
 if me is null then raise exception 'Sign in required' using errcode='42501';end if;
 if p_action='register' and teacher and p_token is null then
  if p_id is null or not huayu_launch.activity_media_teacher_path(p_path)
    or split_part(split_part(p_path,'/',2),'.',1)<>p_id::text then raise exception 'Invalid media identifier or path' using errcode='22023';end if;
  select * into obj from storage.objects where bucket_id='huayu-activity-media' and name=p_path;
  if not found or coalesce((obj.metadata->>'size') !~ '^[1-9][0-9]{0,6}$',true) then
   raise exception 'Uploaded media could not be verified' using errcode='22023';
  end if;
  ext:=split_part(p_path,'.',2);mime:=obj.metadata->>'mimetype';
  kind:=case when ext in ('jpg','png','webp') then 'image' else 'audio' end;
  if (obj.metadata->>'size')::int not between 16 and 1048576
   or not coalesce(case ext when 'jpg' then mime='image/jpeg' when 'png' then mime='image/png' when 'webp' then mime='image/webp'
    when 'mp3' then mime='audio/mpeg' when 'webm' then mime='audio/webm' when 'm4a' then mime='audio/mp4'
    when 'ogg' then mime='audio/ogg' when 'wav' then mime in ('audio/wav','audio/x-wav') end,false) then
   raise exception 'Uploaded media type or size could not be verified' using errcode='22023';
  end if;
  insert into huayu_launch.activity_media_assets(id,owner,path,kind,mime) values(p_id,me,p_path,kind,mime) on conflict(id) do nothing;
  select * into a from huayu_launch.activity_media_assets z where z.id=p_id and z.owner=me and z.path=p_path;
  if not found then raise exception 'Media identifier unavailable' using errcode='42501';end if;
  return jsonb_build_object('ok',true,'id',a.id,'path',a.path);
 elsif p_action='resolve' and teacher and p_token is null then
  if coalesce(cardinality(p_ids),0) not between 1 and 150 then raise exception 'Invalid media identifiers' using errcode='22023';end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',z.id,'path',z.path)),'[]'::jsonb) into assets
   from huayu_launch.activity_media_assets z join storage.objects o on o.bucket_id='huayu-activity-media' and o.name=z.path
   where z.owner=me and z.id=any(p_ids);
  return jsonb_build_object('ok',true,'assets',assets);
 end if;
 if teacher or p_action is null or p_action not in ('read_study','read_exam') then
  raise exception 'Media access unavailable' using errcode='42501';
 end if;
 e:=huayu_launch.entry(p_token,me);
 if e.id is null or e.kind<>substring(p_action from 6) then raise exception 'Media access unavailable' using errcode='42501';end if;
 select u.data into doc from huayu_launch.units u where u.id=e.unit and u.owner=e.owner;
 if doc is null then raise exception 'Media access unavailable' using errcode='42501';end if;
 if e.kind='exam' then
  if p_index is null or p_index not between 0 and 11 or p_line is not null or not exists(
   select 1 from huayu_launch.work w join huayu_launch.exam_forward_state x on x.work_id=w.id
   where w.id=p_work and w.link=e.id and w.student=me and not w.done and x.next_index=p_index
    and x.bank_fingerprint=md5((doc->'exam')::text)
  ) then raise exception 'Only current assessment item media may be read' using errcode='42501';end if;
  item:=doc->'exam'->p_index;q_index:=p_index;
  if jsonb_typeof(item) is distinct from 'object' then raise exception 'Media access unavailable' using errcode='42501';end if;
  media:=huayu_launch.activity_media_slots('exam',item,null,null);
 else
  if p_work is not null or (p_index is null and p_line is null)
    or (p_index is not null and p_index not between 0 and 49) or (p_line is not null and p_line not between 0 and 119)
    then raise exception 'Invalid study item or line' using errcode='22023';end if;
  if p_index is not null then
   item:=doc->'study'->p_index;
   if jsonb_typeof(item) is distinct from 'object' then raise exception 'Media access unavailable' using errcode='42501';end if;
  end if;
  media:=huayu_launch.activity_media_slots('study',item,case when p_line is not null then doc#>'{study,0,reader,lines}'->p_line->'playlistIds' end,p_line);
 end if;
 if media='{}'::jsonb then return jsonb_build_object('ok',true,'media',media,'assets','[]'::jsonb);end if;
 -- Require a class-held token the existing entry function can revalidate on every GET.
 if huayu_launch.activity_media_canonical_token(e.id) is distinct from p_token then
  raise exception 'Media is available through the current class link only' using errcode='42501';
 end if;
 -- Bound retained grants (existing linked learner sees only authored assets).
 delete from huayu_launch.activity_media_grants g where g.learner=me and g.until_at<=now();
 with wanted as (
    select huayu_launch.activity_media_uuid(v) id from jsonb_array_elements(
     jsonb_build_array(media->'imageId',media->'voiceId')||
     coalesce(media->'choiceImageIds','[]'::jsonb)||coalesce(media->'playlistIds','[]'::jsonb)||
     coalesce(media->'referencePlaylistIds','[]'::jsonb)||coalesce(media#>'{reader,0,playlistIds}','[]'::jsonb)
    ) v
 ), granted as (
  insert into huayu_launch.activity_media_grants(learner,asset,link,work_id,q_index,until_at)
  select distinct me,z.id,e.id,p_work,q_index,least(e.expires,now()+interval '4 minutes') from wanted w
   join huayu_launch.activity_media_assets z on z.id=w.id and z.owner=e.owner
   join storage.objects o on o.bucket_id='huayu-activity-media' and o.name=z.path
  on conflict (learner,asset,link,scope_id) do update set q_index=excluded.q_index,until_at=excluded.until_at returning asset
 ) select coalesce(jsonb_agg(jsonb_build_object('id',z.id,'path',z.path)),'[]'::jsonb) into assets
   from granted g join huayu_launch.activity_media_assets z on z.id=g.asset;
 return jsonb_build_object('ok',true,'media',media,'assets',assets);
end
$$;
revoke all on function public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer) to authenticated;

create or replace function huayu_launch.assert_activity_media(p_owner uuid,doc jsonb) returns void
language plpgsql stable security definer set search_path='' as $$
declare x jsonb; line jsonb; k text; n int;
begin
 foreach k in array array['study','exam'] loop
  if jsonb_typeof(doc->k) is distinct from 'array' then continue;end if;
  for x in select value from jsonb_array_elements(doc->k) loop
   if x?'imageId' and not huayu_launch.activity_media_owned(p_owner,jsonb_build_array(x->'imageId'),'image',1)
    then raise exception 'Activity image reference is missing or belongs to another teacher' using errcode='42501';end if;
   if k='exam' then
    if x?'voiceId' and (x->>'type' is distinct from 'listening' or not huayu_launch.activity_media_owned(p_owner,jsonb_build_array(x->'voiceId'),'audio',1))
     then raise exception 'Assessment audio reference is missing or does not belong in this item' using errcode='42501';end if;
    if x?'choiceImageIds' then
     n:=case when jsonb_typeof(x->'options')='array' then jsonb_array_length(x->'options') end;
     if not coalesce(x->>'type' in ('reading','listening') and n between 1 and 5 and
      huayu_launch.activity_media_owned(p_owner,x->'choiceImageIds','image',n,true)
      and jsonb_array_length(x->'choiceImageIds')=n,false)
      then raise exception 'Assessment option image references do not match this item' using errcode='42501';end if;
    end if;
   else
    if (x->'media')?'playlistIds' and not huayu_launch.activity_media_owned(p_owner,x#>'{media,playlistIds}','audio',48)
     then raise exception 'Study audio reference is missing or belongs to another teacher' using errcode='42501';end if;
    if (x->'referenceVoice')?'playlistIds' and not huayu_launch.activity_media_owned(p_owner,x#>'{referenceVoice,playlistIds}','audio',48)
     then raise exception 'Study reference audio is missing or belongs to another teacher' using errcode='42501';end if;
    if jsonb_typeof(x#>'{reader,lines}')='array' then
     for line in select value from jsonb_array_elements(x#>'{reader,lines}') loop
      if line?'playlistIds' and not huayu_launch.activity_media_owned(p_owner,line->'playlistIds','audio',48)
       then raise exception 'Study reader audio is missing or belongs to another teacher' using errcode='42501';end if;
     end loop;
    end if;
   end if;
  end loop;
 end loop;
end
$$;
revoke all on function huayu_launch.assert_activity_media(uuid,jsonb) from public,anon,authenticated;
create or replace function huayu_launch.guard_activity_media() returns trigger
language plpgsql security definer set search_path='' as $$
declare doc jsonb; prior jsonb;
begin
 if tg_table_name='units' then doc:=new.data;if tg_op='UPDATE' then prior:=old.data;end if;
 else doc:=new.snapshot->'unit';if tg_op='UPDATE' then prior:=old.snapshot->'unit';end if;end if;
 if tg_op='UPDATE' and old.owner=new.owner and (prior->'study') is not distinct from (doc->'study') and (prior->'exam') is not distinct from (doc->'exam') then return new;end if;
 perform huayu_launch.assert_activity_media(new.owner,doc);
 return new;
end
$$;
revoke all on function huayu_launch.guard_activity_media() from public,anon,authenticated;
drop trigger if exists huayu_activity_media_owned on huayu_launch.units;
create trigger huayu_activity_media_owned before insert or update of data,owner on huayu_launch.units
 for each row execute function huayu_launch.guard_activity_media();
drop trigger if exists huayu_activity_media_owned on huayu_launch.teacher_prep_drafts;
create trigger huayu_activity_media_owned before insert or update of snapshot,owner on huayu_launch.teacher_prep_drafts
 for each row execute function huayu_launch.guard_activity_media();

-- Keep the deployed snapshot contract. Update only named, exact validation
-- anchors so a newer production branch cannot be silently overwritten.
do $migration$
declare src text; next text;
 before_text text; after_text text;
begin
 src:=pg_get_functiondef('huayu_launch.snapshot_reader_data(jsonb)'::regprocedure);
 if position($part$'playlistIds',l->'playlistIds'$part$ in src)=0 then
  before_text:=$part$'playlist',nullif(huayu_launch.study_audio_refs(l->'playlist'),'[]'::jsonb)$part$;
  after_text:=before_text||$part$,'playlistIds',l->'playlistIds'$part$;
  next:=replace(src,before_text,after_text);
  if next=src then raise exception 'Current reader sanitization did not match activity-media migration anchor';end if;
  execute next;
 end if;

 src:=pg_get_functiondef('public.huayu_launch_snapshot(uuid,text,jsonb)'::regprocedure);
 if position($part$huayu_launch.activity_media_owned(me,item#>'{media,playlistIds}'$part$ in src)=0 then
  before_text:=$part$and not huayu_launch.study_owned_audio_refs(me,item#>'{referenceVoice,playlist}')$part$;
  after_text:=$part$and not huayu_launch.activity_media_owned(me,item#>'{referenceVoice,playlistIds}','audio',48)
      and not huayu_launch.study_owned_audio_refs(me,item#>'{referenceVoice,playlist}')$part$;
  next:=replace(src,before_text,after_text);
  if next=src then raise exception 'Current reference audio rule did not match activity-media migration anchor';end if;
  src:=next;
  before_text:=$part$if not huayu_launch.study_owned_audio_refs(me,m->'playlist') then$part$;
  after_text:=$part$if not huayu_launch.activity_media_owned(me,item#>'{media,playlistIds}','audio',48)
       and not huayu_launch.study_owned_audio_refs(me,m->'playlist') then$part$;
  next:=replace(src,before_text,after_text);
  if next=src then raise exception 'Current study audio rule did not match activity-media migration anchor';end if;
  src:=next;
  before_text:=$part$if item->>'type'='listening' and (not coalesce(huayu_launch.audio(item->>'audio'),false)$part$;
  after_text:=$part$if item->>'type'='listening'
    and not huayu_launch.activity_media_owned(me,jsonb_build_array(item->'voiceId'),'audio',1)
    and (not coalesce(huayu_launch.audio(item->>'audio'),false)$part$;
  next:=replace(src,before_text,after_text);
  if next=src then raise exception 'Current listening audio rule did not match activity-media migration anchor';end if;
  execute next;
 end if;
end
$migration$;
notify pgrst,'reload schema';
commit;
