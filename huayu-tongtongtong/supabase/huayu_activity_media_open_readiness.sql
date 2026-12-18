-- Apply after huayu_activity_media_storage.sql. Readiness bit only; exam asset
-- identifiers and objects stay behind exact-current-question authorization.
begin;
do $migration$
declare
 src text:=pg_get_functiondef('public.huayu_launch_open(text)'::regprocedure);
 anchor text:=$anchor$'audio',case when v->>'type'='listening' then v->>'audio' end,'options'$anchor$;
 updated text;
begin
 if position($marker$'hasStoredAudio',case when v->>'type'='listening'$marker$ in src)>0 and position($marker$'hasStoredMedia',$marker$ in src)>0 then return;end if;
 updated:=replace(src,anchor,$new$'audio',case when v->>'type'='listening' then v->>'audio' end,'hasStoredAudio',case when v->>'type'='listening' then huayu_launch.activity_media_owned(u.owner,jsonb_build_array(v->'voiceId'),'audio',1) and coalesce(huayu_launch.activity_media_canonical_token(l.id)=p_token,false) else false end,'hasStoredMedia',(v ? 'imageId' or (v->>'type'='listening' and v ? 'voiceId') or exists(select 1 from jsonb_array_elements(case when jsonb_typeof(v->'choiceImageIds')='array' then v->'choiceImageIds' else '[]'::jsonb end) m(ref) where m.ref<>'null'::jsonb)),'options'$new$);
 if updated=src then raise exception 'Learner open has changed: exact assessed listening audio field anchor not found';end if;
 execute updated;
end
$migration$;
notify pgrst,'reload schema';
commit;
