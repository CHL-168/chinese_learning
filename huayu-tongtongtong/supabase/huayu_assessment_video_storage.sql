-- Additive assessment stimulus video support. Apply AFTER activity media base,
-- slide alias, and open readiness; BEFORE whole-paper release migration.
-- Never expose video scripts or IDs at learner open. The existing current-item
-- descriptor/Storage RLS is the only student access path.
begin;
set local lock_timeout='3s';
do $m$
declare old_types text[]:=array['image/jpeg','image/png','image/webp','audio/mpeg','audio/webm','audio/mp4','audio/ogg','audio/wav','audio/x-wav'];
begin
 if not exists(select 1 from storage.buckets where id='huayu-activity-media' and not public and file_size_limit=1048576 and
  (allowed_mime_types @> old_types and cardinality(allowed_mime_types)=9 or allowed_mime_types @> (old_types||array['video/mp4','video/webm']) and cardinality(allowed_mime_types)=11))
 then raise exception 'Unexpected media bucket; no migration applied';end if;
 update storage.buckets set allowed_mime_types=old_types||array['video/mp4','video/webm'] where id='huayu-activity-media';
end
$m$;
alter table huayu_launch.activity_media_assets drop constraint if exists activity_media_assets_kind_check;
alter table huayu_launch.activity_media_assets add constraint activity_media_assets_kind_check check(kind in ('audio','image','video'));
-- Preserve the existing 12-item limits until whole-paper migration opts in.
-- Preserve alias handling, existing exact owner/cursor predicates and grants.
do $m$
declare src text; next text; fn regprocedure; r record;
begin
 for r in select * from (values
 ('huayu_launch.activity_media_teacher_path(text)', 'jpg|png|webp|mp3|webm|m4a|ogg|wav','jpg|png|webp|mp3|webm|m4a|ogg|wav|mp4|vwebm'),
 ('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)', $a$kind:=case when ext in ('jpg','png','webp') then 'image' else 'audio' end;$a$, $a$kind:=case when ext in ('jpg','png','webp') then 'image' when ext in ('mp4','vwebm') then 'video' else 'audio' end;$a$),
 ('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)', $a$when 'mp3' then mime='audio/mpeg'$a$,$a$when 'mp4' then mime='video/mp4' when 'vwebm' then mime='video/webm' when 'mp3' then mime='audio/mpeg'$a$),
 ('huayu_launch.activity_media_slots(text,jsonb,jsonb,integer)', $a$'voiceId',case when q->>'type'='listening' then q->'voiceId' end,$a$,$a$'videoId',case when q->>'type'='speaking' and q->>'tocflType'='a-speak-video' then q->'videoId' end,'voiceId',case when q->>'type'='listening' then q->'voiceId' end,$a$),
 ('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)', $a$jsonb_build_array(media->'imageId',media->'voiceId')$a$,$a$jsonb_build_array(media->'imageId',media->'voiceId',media->'videoId')$a$),
 ('huayu_launch.assert_activity_media(uuid,jsonb)', $a$if k='exam' then$a$,$a$if x?'videoId' and not coalesce(k='exam' and x->>'type'='speaking' and x->>'tocflType'='a-speak-video' and huayu_launch.activity_media_owned(p_owner,jsonb_build_array(x->'videoId'),'video',1),false) then raise exception 'Assessment video reference is invalid or does not belong in this item' using errcode='42501';end if;
   if k='exam' then$a$)
 ) as p(f,a,b) loop
  fn:=r.f::regprocedure;src:=pg_get_functiondef(fn);
  if position(r.b in src)>0 then continue;end if;
  next:=replace(src,r.a,r.b);
  if next=src then raise exception 'Unexpected video migration anchor in %',r.f;end if;
  execute next;
 end loop;
 -- Readiness flags only; do not emit videoId/script/path in open.
 fn:='public.huayu_launch_open(text)'::regprocedure;src:=pg_get_functiondef(fn);
 if position($a$'hasStoredVideo',$a$ in src)=0 then
  next:=replace(src,$a$'hasStoredMedia',$a$,$a$'hasStoredVideo',case when v->>'type'='speaking' and v->>'tocflType'='a-speak-video' then huayu_launch.activity_media_owned(u.owner,jsonb_build_array(v->'videoId'),'video',1) and coalesce(huayu_launch.activity_media_canonical_token(l.id)=p_token,false) else false end,'hasStoredMedia',$a$);
  if next=src then raise exception 'Missing open readiness anchor';end if;execute next;
 end if;
 -- A video description stimulus is an internal script, not learner-visible text.
 src:=pg_get_functiondef(fn);
 if position($a$'stimulus',case when v->>'type'!='listening' and coalesce(v->>'tocflType','')<>'a-speak-video' then v->>'stimulus' end$a$ in src)=0 then
  next:=replace(src,$a$'stimulus',case when v->>'type'!='listening' then v->>'stimulus' end$a$,$a$'stimulus',case when v->>'type'!='listening' and coalesce(v->>'tocflType','')<>'a-speak-video' then v->>'stimulus' end$a$);
  if next=src then raise exception 'Missing learner stimulus projection anchor';end if;execute next;
 end if;
end
$m$;
notify pgrst,'reload schema';
commit;
