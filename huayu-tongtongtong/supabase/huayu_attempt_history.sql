begin;

-- Existing work IDs, bytes, feedback and answers are deliberately not changed.
alter table huayu_launch.work add column if not exists attempt_no integer not null default 1;
alter table huayu_launch.work add column if not exists attempt_started_at timestamptz;
alter table huayu_launch.work add column if not exists attempt_submitted_at timestamptz;
alter table huayu_launch.work alter column attempt_started_at set default now();
do $ddl$
begin
  if not exists(select 1 from pg_constraint where conrelid='huayu_launch.work'::regclass and conname='huayu_work_attempt_sequence_valid') then
    alter table huayu_launch.work add constraint huayu_work_attempt_sequence_valid check (attempt_no between 1 and 12);
  end if;
  if not exists(select 1 from pg_constraint where conrelid='huayu_launch.work'::regclass and conname='huayu_work_link_student_attempt_key') then
    alter table huayu_launch.work add constraint huayu_work_link_student_attempt_key unique(link,student,attempt_no);
  end if;
end
$ddl$;
alter table huayu_launch.work drop constraint if exists work_link_student_key;

create or replace function huayu_launch.attempt_view(w huayu_launch.work, kind text)
returns jsonb language sql stable set search_path=''
as $fn$
select case when (w).id is null then null::jsonb else jsonb_build_object(
  'id',(w).id,'number',(w).attempt_no,'step',(w).step,'done',(w).done,
  'started_at',(w).attempt_started_at,'submitted_at',(w).attempt_submitted_at,
  'score',case when kind='exam' and (w).done then (w).score end,
  'total',case when kind='exam' and (w).done then (w).total end
) end
$fn$;
revoke all on function huayu_launch.attempt_view(huayu_launch.work,text) from public,anon,authenticated;

create or replace function huayu_launch.attempt_result(w huayu_launch.work, k text)
returns jsonb language sql stable set search_path=''
as $fn$
select jsonb_build_object(
 'ok',true,'work_id', (w).id,'attempt_no',(w).attempt_no,'done',(w).done,'step',(w).step,
 'score',case when k='exam' and (w).done then (w).score end,
 'total',case when k='exam' and (w).done then (w).total end,
 'notes',case when k='exam' and (w).done then coalesce((w).details,'[]'::jsonb) else '[]'::jsonb end,
 'feedback',case when (w).done then (w).feedback end
)
$fn$;
revoke all on function huayu_launch.attempt_result(huayu_launch.work,text) from public,anon,authenticated;

create or replace function public.huayu_launch_attempts(p_action text,p_token text,p_work uuid default null)
returns jsonb language plpgsql security definer set search_path=''
as $fn$
declare
 me uuid:=auth.uid(); li huayu_launch.links; current_work huayu_launch.work; target huayu_launch.work; records jsonb;
begin
 if me is null then raise exception 'Authentication required' using errcode='42501'; end if;
 li:=huayu_launch.entry(p_token,me);
 if li.id is null or li.kind not in ('study','exam') or not exists(select 1 from huayu_launch.units u where u.id=li.unit and u.owner=li.owner) then
  raise exception 'Activity not available' using errcode='42501'; end if;
 if p_action is null or p_action not in ('session','start','repeat','result') then
  raise exception 'Unknown attempt action' using errcode='22023'; end if;
 if p_action='result' then
  select w.* into target from huayu_launch.work w where w.id=p_work and w.link=li.id and w.student=me and w.done;
  if target.id is null then raise exception 'Submitted attempt not available' using errcode='42501'; end if;
  return huayu_launch.attempt_result(target,li.kind);
 end if;
 if p_action in ('start','repeat') then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text,83));
  -- Recheck the same permission gate after waiting for concurrent submission.
  li:=huayu_launch.entry(p_token,me);
  if li.id is null then raise exception 'Activity not available' using errcode='42501'; end if;
 end if;
 select w.* into current_work from huayu_launch.work w where w.link=li.id and w.student=me order by w.attempt_no desc limit 1;
 if p_action='start' and current_work.id is null then
  if not exists(select 1 from huayu_launch.units u where u.id=li.unit and u.owner=li.owner and
      case when jsonb_typeof(u.data->li.kind)='array' then jsonb_array_length(u.data->li.kind)>0 else false end) then
   raise exception 'This activity has no items' using errcode='22023';
  end if;
  insert into huayu_launch.work(link,student,step,attempt_no) values(li.id,me,1,1) returning * into current_work;
 elsif p_action='repeat' then
  select w.* into target from huayu_launch.work w where w.id=p_work and w.link=li.id and w.student=me and w.done;
  if target.id is null then raise exception 'Submitted attempt not available' using errcode='42501';end if;
  if current_work.id=target.id and current_work.done then
   if target.attempt_no>=12 then raise exception 'This activity already has 12 attempts' using errcode='PT409';end if;
   insert into huayu_launch.work(link,student,step,attempt_no) values(li.id,me,1,target.attempt_no+1) returning * into current_work;
  elsif current_work.attempt_no=target.attempt_no+1 and not current_work.done then
   -- A retried click or second tab resumes the same newly created attempt.
   null;
  else
   raise exception 'The active attempt changed; reopen the activity list' using errcode='PT409';
  end if;
 end if;
 select coalesce(jsonb_agg(huayu_launch.attempt_view(w,li.kind) order by w.attempt_no desc),'[]'::jsonb)
 into records from huayu_launch.work w where w.link=li.id and w.student=me;
 return jsonb_build_object('ok',true,'current',huayu_launch.attempt_view(current_work,li.kind),'attempts',records,'maximum',12);
end
$fn$;
revoke all on function public.huayu_launch_attempts(text,text,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_attempts(text,text,uuid) to authenticated;

create or replace function huayu_launch.attempt_apply(
 p_token text,p_work uuid,p_step integer,p_done boolean,p_answers jsonb,p_voice jsonb,p_legacy boolean
)
returns jsonb language plpgsql security definer set search_path=''
as $fn$
declare
 me uuid:=auth.uid(); li huayu_launch.links; w huayu_launch.work; bank jsonb;
 n integer; q jsonb; i integer; result_score integer:=0; possible integer:=0; notes jsonb:='[]'; chosen text; clip text;
begin
 li:=huayu_launch.entry(p_token,me);
 if li.id is null or p_step is null or p_done is null or li.kind not in ('study','exam') then return null;end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text,83));
 li:=huayu_launch.entry(p_token,me);
 if li.id is null then return null;end if;
 select z.* into w from huayu_launch.work z where z.link=li.id and z.student=me
   and ((p_legacy and z.attempt_no=1) or (not p_legacy and z.id=p_work)) for update;
 if not p_legacy and w.id is null then raise exception 'Attempt not available' using errcode='42501'; end if;
 if w.done then return huayu_launch.attempt_result(w,li.kind); end if;
 select u.data->li.kind into bank from huayu_launch.units u where u.id=li.unit and u.owner=li.owner;
 if jsonb_typeof(bank) is distinct from 'array' then return null; end if;
 n:=jsonb_array_length(bank);
 if p_step not between 1 and n or (p_done and p_step<>n) then return null;end if;
 if p_done and li.kind='exam' then
  if jsonb_typeof(p_answers) is distinct from 'object' or pg_catalog.pg_column_size(p_answers)>1000
   or jsonb_typeof(p_voice) is distinct from 'object' or pg_catalog.pg_column_size(p_voice)>600000 then return null;end if;
  -- Repeated submissions retain their exact recording, but have a bounded per-account footprint.
  if pg_catalog.pg_column_size(p_voice)>10 and pg_catalog.pg_column_size(p_voice)+coalesce((
   select sum(pg_catalog.pg_column_size(z.voice)) from huayu_launch.work z where z.student=me and z.done
  ),0)>20000000 then raise exception 'Activity recording storage limit reached' using errcode='54000';end if;
  for i in 0..n-1 loop
   q:=bank->i;
   if q->>'type'='speaking' then
    clip:=p_voice->>i::text;if not coalesce(huayu_launch.audio(clip),false) then return null;end if;
    notes:=notes||jsonb_build_array(jsonb_build_object('type','speaking','reason',q->>'reason'));
   else
    if coalesce(q->>'type','') not in ('reading','listening') or jsonb_typeof(q->'options') is distinct from 'array' then return null;end if;
    chosen:=p_answers->>i::text;
    if coalesce(chosen,'') !~ '^[0-4]$' or chosen::int>=jsonb_array_length(q->'options') or coalesce(q->>'answer','') !~ '^[0-4]$' or (q->>'answer')::int>=jsonb_array_length(q->'options') then return null;end if;
    possible:=possible+1;result_score:=result_score+(chosen=(q->>'answer'))::int;
    notes:=notes||jsonb_build_array(jsonb_build_object('type',q->>'type','correct',(q->'options')->((q->>'answer')::int),'reason',q->>'reason'));
   end if;
  end loop;
 end if;
 if w.id is null then  -- Old clients keep first-attempt semantics.
  insert into huayu_launch.work(link,student,step,attempt_no) values(li.id,me,p_step,1) returning * into w;
 end if;
 update huayu_launch.work z set step=greatest(z.step,p_step),done=p_done,
   score=case when p_done and li.kind='exam' then result_score end,
   total=case when p_done and li.kind='exam' then possible end,
   details=case when p_done and li.kind='exam' then notes end,
   voice=case when p_done and li.kind='exam' then p_voice end,
   attempt_submitted_at=case when p_done then now() end,updated=now()
 where z.id=w.id and z.student=me and z.link=li.id returning z.* into w;
 if p_done and li.kind='exam' then
  insert into huayu_launch.item_choices(work_id,idx,choice)
   select w.id,t.n::int-1,(p_answers->>((t.n-1)::text))::int
   from jsonb_array_elements(bank) with ordinality t(q,n)
   where t.n<=150 and t.q->>'type' in ('reading','listening')
   on conflict(work_id,idx) do nothing;
 end if;
 return huayu_launch.attempt_result(w,li.kind);
end
$fn$;
revoke all on function huayu_launch.attempt_apply(text,uuid,integer,boolean,jsonb,jsonb,boolean) from public,anon,authenticated;

-- Anonymous callers cannot inspect or change attempts; class access still uses the release entry gate.
create or replace function public.huayu_launch_attempt_progress(p_token text,p_work uuid,p_step integer,p_done boolean,p_answers jsonb default null,p_voice jsonb default null)
returns jsonb language sql security definer set search_path='' as $fn$
 select huayu_launch.attempt_apply(p_token,p_work,p_step,p_done,p_answers,p_voice,false)
$fn$;
revoke all on function public.huayu_launch_attempt_progress(text,uuid,integer,boolean,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_attempt_progress(text,uuid,integer,boolean,jsonb,jsonb) to authenticated;

create or replace function public.huayu_launch_progress(p_token text,p_step integer,p_done boolean,p_answers jsonb default null,p_voice jsonb default null)
returns jsonb language sql security definer set search_path='' as $fn$
 select huayu_launch.attempt_apply(p_token,null,p_step,p_done,p_answers,p_voice,true)
$fn$;
create or replace function public.huayu_launch_progress_with_choices(p_token text,p_step integer,p_done boolean,p_answers jsonb default null,p_voice jsonb default null)
returns jsonb language sql security definer set search_path='' as $fn$
 select huayu_launch.attempt_apply(p_token,null,p_step,p_done,p_answers,p_voice,true)
$fn$;
revoke all on function public.huayu_launch_progress(text,integer,boolean,jsonb,jsonb),public.huayu_launch_progress_with_choices(text,integer,boolean,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_progress(text,integer,boolean,jsonb,jsonb),public.huayu_launch_progress_with_choices(text,integer,boolean,jsonb,jsonb) to authenticated;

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
  select * into w from huayu_launch.work z where z.link=l.id and z.student=me
   and ((p_work is null and z.attempt_no=1) or (p_work is not null and z.id=p_work));
  if p_work is not null and w.id is null then raise exception 'Attempt not available' using errcode='42501';end if;
  select u.data->l.kind into bank from huayu_launch.units u where u.id=l.unit and u.owner=l.owner;
  if jsonb_typeof(bank) is distinct from 'array' then raise exception 'Unit unavailable' using errcode='42501';end if;
  if p_action='student_state' then
   select coalesce(jsonb_agg(jsonb_build_object('index',x.idx,'has_clip',x.has_clip,
    'feedback',x.published_feedback,'score',x.published_score) order by x.idx),'[]'::jsonb) into payload
   from (
    select (t.n-1)::int idx,r.published_feedback,r.published_score,r.published_at,
     case when l.kind='study' then r.media is not null
      else t.q->>'type'='speaking' and coalesce(huayu_launch.audio(w.voice->>((t.n-1)::text)),false) end has_clip
    from jsonb_array_elements(bank) with ordinality t(q,n)
    left join huayu_launch.item_reviews r on r.work_id=w.id and r.item_idx=t.n-1
    where w.id is not null and t.n<=150 and (l.kind='study' or w.done)
   ) x where x.has_clip or x.published_at is not null;
   return jsonb_build_object('ok',true,'done',coalesce(w.done,false),'work_id',w.id,'attempt_no',w.attempt_no,'items',payload);
  end if;
  if p_action='student_clip' and l.kind='exam' then
   if w.id is null or not w.done or p_index is null or p_index not between 0 and 149 or p_index>=jsonb_array_length(bank)
      or coalesce(bank->p_index->>'type','')<>'speaking' then raise exception 'Exam recording not available' using errcode='42501';end if;
   clip:=w.voice->>p_index::text;
   return jsonb_build_object('ok',true,'voice',case when huayu_launch.audio(clip) then clip end);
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
    when x.kind='exam' and x.done then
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

create or replace function public.huayu_launch_history(
 p_action text default 'list', p_label text default null, p_link uuid default null, p_class uuid default null
)
returns jsonb
language plpgsql security definer
set search_path = pg_catalog,public
as $fn$
declare
 me uuid := auth.uid();
 result_id uuid;
 label_text text := btrim(coalesce(p_label,''));
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
   raise exception 'Teacher access required' using errcode='42501';
 end if;
 if p_action = 'create' then
   if length(label_text) not between 1 and 80 then raise exception 'Class label must contain 1 to 80 characters'; end if;
   insert into huayu_launch.history_classes(owner,label) values(me,label_text)
   on conflict(owner,label) do nothing returning id into result_id;
   if result_id is null then select c.id into result_id from huayu_launch.history_classes c where c.owner=me and c.label=label_text; end if;
   return jsonb_build_object('id',result_id);
 elsif p_action = 'bind' then
   if not exists(select 1 from huayu_launch.links l where l.id=p_link and l.owner=me)
      or not exists(select 1 from huayu_launch.history_classes c where c.id=p_class and c.owner=me) then
     raise exception 'Class or activity not available' using errcode='42501';
   end if;
   insert into huayu_launch.history_link_classes(link,class) values(p_link,p_class) on conflict(link) do nothing;
   if not exists(select 1 from huayu_launch.history_link_classes x where x.link=p_link and x.class=p_class) then
     raise exception 'Activity already assigned to a class' using errcode='23505';
   end if;
   return jsonb_build_object('ok',true);
 elsif p_action <> 'list' or p_action is null then
   raise exception 'Unsupported history action';
 end if;
 return jsonb_build_object(
   'classes',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'label',c.label) order by c.created desc),'[]'::jsonb)
      from huayu_launch.history_classes c where c.owner=me),
   'assignments',(select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'class_id',c.id,'unit_id',l.unit)),'[]'::jsonb)
      from huayu_launch.links l left join huayu_launch.history_link_classes a on a.link=l.id
      left join huayu_launch.history_classes c on c.id=a.class and c.owner=me where l.owner=me),
   'work',(select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.id),'[]'::jsonb) from (
      select w.id,l.id link_id,u.id unit_id,c.id class_id,s.id learner_id,s.label,u.title,l.kind,
             w.done,w.score,w.total,w.updated updated_at,w.attempt_no,w.attempt_started_at,w.attempt_submitted_at,
             (w.done and w.voice is not null and w.voice <> 'null'::jsonb and w.voice <> '{}'::jsonb) has_voice,
             (nullif(btrim(w.feedback),'') is not null) has_feedback
      from huayu_launch.work w join huayu_launch.links l on l.id=w.link and l.owner=me
      join huayu_launch.units u on u.id=l.unit and u.owner=me join huayu_launch.learners s on s.id=w.student and s.owner=me
      left join huayu_launch.history_link_classes a on a.link=l.id
      left join huayu_launch.history_classes c on c.id=a.class and c.owner=me
      order by w.updated desc,w.id limit 201) x)
 );
end
$fn$;
revoke all on function public.huayu_launch_history(text,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_history(text,text,uuid,uuid) to authenticated;



-- Author-only, scoped to one learner and one release version referenced by an authorized work.
create or replace function public.huayu_launch_teacher_attempts(p_work uuid)
returns jsonb language plpgsql security definer set search_path=''
as $fn$
declare me uuid:=auth.uid(); anchor huayu_launch.work; li huayu_launch.links; payload jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception 'Teacher access required' using errcode='42501';end if;
 select w.* into anchor from huayu_launch.work w join huayu_launch.links l on l.id=w.link and l.owner=me
 join huayu_launch.units u on u.id=l.unit and u.owner=me join huayu_launch.learners s on s.id=w.student and s.owner=me
 where w.id=p_work;
 if anchor.id is null then raise exception 'Work not available' using errcode='42501';end if;
 select * into li from huayu_launch.links where id=anchor.link and owner=me;
 select coalesce(jsonb_agg(huayu_launch.attempt_view(w,li.kind)||jsonb_build_object(
   'published_feedback_count',(select count(*) from huayu_launch.item_reviews r where r.work_id=w.id and r.published_at is not null)
  ) order by w.attempt_no desc),'[]'::jsonb)
 into payload from huayu_launch.work w where w.link=anchor.link and w.student=anchor.student;
 return jsonb_build_object('ok',true,'attempts',payload);
end
$fn$;
revoke all on function public.huayu_launch_teacher_attempts(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_teacher_attempts(uuid) to authenticated;

commit;
