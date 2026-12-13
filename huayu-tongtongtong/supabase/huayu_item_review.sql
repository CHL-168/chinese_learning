begin;
-- Additive migration; existing grant, progress, grading and invitation functions are unchanged.
create table if not exists huayu_launch.item_reviews (
 work_id uuid not null references huayu_launch.work(id) on delete cascade,
 item_idx integer not null check(item_idx between 0 and 149),
 media_mime text,
 media bytea,
 media_at timestamptz,
 draft_feedback text check(length(draft_feedback)<=500),
 draft_score integer check(draft_score between 0 and 3),
 published_feedback text check(length(published_feedback)<=500),
 published_score integer check(published_score between 0 and 3),
 published_at timestamptz,
 primary key(work_id,item_idx),
 check((media is null and media_mime is null and media_at is null) or
  (media is not null and media_mime is not null and media_at is not null and octet_length(media) between 16 and 345000 and media_mime in ('audio/mpeg','audio/webm','audio/mp4','audio/ogg','audio/wav','audio/x-wav')))
);
alter table huayu_launch.item_reviews enable row level security;
revoke all on huayu_launch.item_reviews from public,anon,authenticated;

create or replace function public.huayu_launch_item_review(
 p_action text, p_token text default null, p_work uuid default null, p_index integer default null,
 p_clip text default null, p_feedback text default null, p_score integer default null
)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 me uuid:=auth.uid(); l huayu_launch.links; w huayu_launch.work; rec huayu_launch.item_reviews;
 bank jsonb; q jsonb; payload jsonb; raw bytea; mt text; clip text;
 teacher boolean:=coalesce(huayu_suite.is_teacher(me),false);
 lim_work bigint; lim_learner bigint; same bigint;
begin
 if me is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_action in ('student_state','save_clip','student_clip') then
  l:=huayu_launch.entry(p_token,me);
  if l.id is null or l.kind not in('study','exam') then raise exception 'Activity not available' using errcode='42501';end if;
  if p_action='save_clip' then perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text,83));end if;
  select * into w from huayu_launch.work z where z.link=l.id and z.student=me;
  select u.data->l.kind into bank from huayu_launch.units u where u.id=l.unit and u.owner=l.owner;
  if jsonb_typeof(bank) is distinct from 'array' then raise exception 'Unit unavailable' using errcode='42501';end if;
  if p_action='student_state' then
   select coalesce(jsonb_agg(jsonb_build_object('index',r.item_idx,
    'has_clip',r.media is not null, 'feedback',r.published_feedback, 'score',r.published_score)
    order by r.item_idx),'[]'::jsonb) into payload
   from huayu_launch.item_reviews r where r.work_id=w.id and (r.media is not null or r.published_at is not null)
    and (l.kind='study' or w.done);
   return jsonb_build_object('ok',true,'done',coalesce(w.done,false),'items',payload);
  end if;
  if l.kind<>'study' or w.id is null then raise exception 'Study item not available' using errcode='42501';end if;
  if p_index is null or p_index<0 or p_index>149 or p_index>=jsonb_array_length(bank) or p_index>=w.step then
    raise exception 'Unknown study item' using errcode='22023';end if;
  select * into rec from huayu_launch.item_reviews r where r.work_id=w.id and r.item_idx=p_index for update;
  if p_action='student_clip' then
   return jsonb_build_object('ok',true,'voice',case when rec.media is not null then 'data:'||rec.media_mime||';base64,'||replace(encode(rec.media,'base64'), E'\n','') end);
  end if;
  if p_clip is null or length(p_clip)>460040 or p_clip !~ '^data:audio/(mpeg|webm|mp4|ogg|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}$'
   or not coalesce(huayu_launch.audio(p_clip),false) then raise exception 'Unsupported recording' using errcode='22023'; end if;
  mt:=split_part(split_part(p_clip,';',1),':',2);
  begin raw:=decode(split_part(p_clip,',',2),'base64');exception when invalid_parameter_value or data_exception then raise exception 'Invalid recording format' using errcode='22023';end;
  if octet_length(raw) not between 16 and 345000 then raise exception 'Recording size not supported' using errcode='22023'; end if;
  if not(case mt
   when 'audio/webm' then substring(raw from 1 for 4)=decode('1a45dfa3','hex')
   when 'audio/mp4' then substring(raw from 5 for 4)=convert_to('ftyp','UTF8')
   when 'audio/ogg' then substring(raw from 1 for 4)=convert_to('OggS','UTF8')
   when 'audio/mpeg' then substring(raw from 1 for 3)=convert_to('ID3','UTF8') or (get_byte(raw,0)=255 and (get_byte(raw,1)&224)=224)
   else substring(raw from 1 for 4)=convert_to('RIFF','UTF8') and substring(raw from 9 for 4)=convert_to('WAVE','UTF8') end) then
    raise exception 'Unsupported recording format or size' using errcode='22023';end if;
  -- Retrying exact bytes must not overwrite instructor feedback or need another upload version.
  if rec.media=raw and rec.media_mime=mt then return jsonb_build_object('ok',true,'index',p_index,'saved',true);end if;
  if w.done or rec.draft_feedback is not null or rec.published_at is not null then raise exception 'Recording cannot be replaced after submission or review' using errcode='55000';end if;
  same:=coalesce(octet_length(rec.media),0);
  select coalesce(sum(octet_length(r.media)),0) into lim_work from huayu_launch.item_reviews r where r.work_id=w.id;
  select coalesce(sum(octet_length(r.media)),0) into lim_learner from huayu_launch.item_reviews r
   join huayu_launch.work z on z.id=r.work_id and z.student=me;
  if lim_work-same+octet_length(raw)>2000000 or lim_learner-same+octet_length(raw)>20000000 then
   raise exception 'Recording storage limit reached' using errcode='54000';end if;
  insert into huayu_launch.item_reviews(work_id,item_idx,media_mime,media,media_at)
   values(w.id,p_index,mt,raw,now())
   on conflict(work_id,item_idx) do update set media_mime=excluded.media_mime,media=excluded.media,media_at=excluded.media_at
   where huayu_launch.item_reviews.draft_feedback is null and huayu_launch.item_reviews.published_at is null;
  if not found then raise exception 'Recording cannot be replaced after review' using errcode='55000';end if;
  return jsonb_build_object('ok',true,'index',p_index,'saved',true);
 end if;

 if not teacher then raise exception 'Teacher access required' using errcode='42501';end if;
 if p_action='teacher_summary' then
  select coalesce(jsonb_agg(to_jsonb(bits)),'[]'::jsonb) into payload from (
   select x.id,
    (select count(*) from huayu_launch.item_reviews r where r.work_id=x.id and r.media is not null) clip_count,
    (select count(*) from huayu_launch.item_reviews r where r.work_id=x.id and r.published_at is not null) published_count,
    case when x.kind='study' then (select count(*) from huayu_launch.item_reviews r where r.work_id=x.id and r.media is not null and r.published_at is null)
    when x.kind='exam' and x.done and nullif(btrim(x.feedback),'') is null then
     (select count(*) from jsonb_array_elements(x.bank) with ordinality t(q,idx)
      where t.q->>'type'='speaking' and huayu_launch.audio(x.voice->>((t.idx-1)::text))
       and not exists(select 1 from huayu_launch.item_reviews r where r.work_id=x.id and r.item_idx=t.idx-1 and r.published_at is not null))
    else 0 end pending_count
   from (select z.id,z.done,z.feedback,z.voice,a.kind,
          case when jsonb_typeof(u.data->'exam')='array' then u.data->'exam' else '[]'::jsonb end bank
         from huayu_launch.work z
         join huayu_launch.links a on a.id=z.link and a.owner=me
         join huayu_launch.units u on u.id=a.unit and u.owner=me
         join huayu_launch.learners st on st.id=z.student and st.owner=me
         order by z.updated desc,z.id limit 201) x
  ) bits;
  return jsonb_build_object('ok',true,'work',payload);
 end if;
 if p_action is null or p_action not in ('teacher_items','teacher_clip','teacher_draft','teacher_publish') then
  raise exception 'Unknown assessment action' using errcode='22023';end if;
 select z.* into w from huayu_launch.work z join huayu_launch.links a on a.id=z.link and a.owner=me
 join huayu_launch.units u on u.id=a.unit and u.owner=me
 join huayu_launch.learners st on st.id=z.student and st.owner=me
 where z.id=p_work;
 if w.id is null then raise exception 'Work not available' using errcode='42501';end if;
 select * into l from huayu_launch.links a where a.id=w.link and a.owner=me;
 select u.data->l.kind into bank from huayu_launch.units u where u.id=l.unit and u.owner=me;
 if jsonb_typeof(bank) is distinct from 'array' or l.kind not in('study','exam') or
    (l.kind='exam' and not w.done) then raise exception 'Submitted assessment not available' using errcode='42501';end if;
 if p_action='teacher_items' then
  select coalesce(jsonb_agg(jsonb_build_object('index',t.idx::int-1,'type',coalesce(t.question->>'type','study'),
   'prompt',left(t.question->>'prompt',300),'has_clip',r.media is not null or coalesce(huayu_launch.audio(w.voice->>((t.idx-1)::text)),false),
   'draft_feedback',r.draft_feedback,'draft_score',r.draft_score,'published_feedback',r.published_feedback,
   'published_score',r.published_score,'published',r.published_at is not null) order by t.idx),'[]'::jsonb)
   into payload from jsonb_array_elements(bank) with ordinality t(question,idx)
   left join huayu_launch.item_reviews r on r.work_id=w.id and r.item_idx=t.idx-1
   where t.idx<=150;
  return jsonb_build_object('ok',true,'items',payload,'legacy_feedback',w.feedback);
 end if;
 if p_index is null or p_index<0 or p_index>149 or p_index>=jsonb_array_length(bank) then raise exception 'Unknown assessment item' using errcode='22023'; end if;
 q:=bank->p_index;
 select * into rec from huayu_launch.item_reviews r where r.work_id=w.id and r.item_idx=p_index for update;
 if l.kind='study' and rec.media is null then raise exception 'Confirmed practice recording not available' using errcode='42501';end if;
 if p_action='teacher_clip' then
  clip:=case when l.kind='study' then 'data:'||rec.media_mime||';base64,'||replace(encode(rec.media,'base64'), E'\n','')
        when q->>'type'='speaking' and huayu_launch.audio(w.voice->>p_index::text) then w.voice->>p_index::text end;
  return jsonb_build_object('ok',true,'voice',clip);
 end if;
 if p_score is not null and (l.kind<>'exam' or coalesce(q->>'type','')<>'speaking' or p_score not between 0 and 3) then
  raise exception 'Score allowed only for formal speaking response' using errcode='22023';end if;
 if length(coalesce(btrim(p_feedback),'')) not between 1 and 500 then raise exception 'Feedback must have 1 to 500 characters' using errcode='22023';end if;
 insert into huayu_launch.item_reviews(work_id,item_idx,draft_feedback,draft_score,published_feedback,published_score,published_at)
  values(w.id,p_index,btrim(p_feedback),p_score,case when p_action='teacher_publish' then btrim(p_feedback) end,
   case when p_action='teacher_publish' then p_score end,case when p_action='teacher_publish' then now() end)
  on conflict(work_id,item_idx) do update set draft_feedback=excluded.draft_feedback,draft_score=excluded.draft_score,
   published_feedback=coalesce(excluded.published_feedback,huayu_launch.item_reviews.published_feedback),
   published_score=case when excluded.published_at is null then huayu_launch.item_reviews.published_score else excluded.published_score end,
   published_at=coalesce(excluded.published_at,huayu_launch.item_reviews.published_at);
 return jsonb_build_object('ok',true,'published',p_action='teacher_publish');
end
$fn$;
revoke all on function public.huayu_launch_item_review(text,text,uuid,integer,text,text,integer) from public,anon,authenticated;
grant execute on function public.huayu_launch_item_review(text,text,uuid,integer,text,text,integer) to authenticated;
commit;
