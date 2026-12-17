begin;
-- Short classroom practice only. Existing graded records, released links,
-- teacher feedback, and student IDs are retained. No new public routes or grants to anon.
create table if not exists huayu_launch.exam_forward_state(
 work_id uuid primary key references huayu_launch.work(id) on delete cascade,
 bank_fingerprint text not null,
 next_index integer not null default 0 check(next_index between 0 and 150),
 answers jsonb not null default '{}'::jsonb,
 voice jsonb not null default '{}'::jsonb
);
alter table huayu_launch.exam_forward_state enable row level security;
revoke all on table huayu_launch.exam_forward_state from public,anon,authenticated;

-- Deploy in two phases: keep unadopted legacy pages working while Pages builds.
create table if not exists huayu_launch.exam_forward_release(
 singleton boolean primary key check(singleton),
 enforced boolean not null default false
);
alter table huayu_launch.exam_forward_release enable row level security;
revoke all on table huayu_launch.exam_forward_release from public,anon,authenticated;
insert into huayu_launch.exam_forward_release(singleton) values(true) on conflict(singleton) do nothing;


-- Mask speaking reasons from assessment receipts; published teacher feedback
-- is exposed separately by the existing item-review endpoint.
create or replace function huayu_launch.attempt_result(w huayu_launch.work,k text)
returns jsonb language sql stable set search_path=''
as $fn$
select jsonb_build_object(
 'ok',true,'work_id',(w).id,'attempt_no',(w).attempt_no,'done',(w).done,'step',(w).step,
 'score',case when k='exam' and (w).done then (w).score end,
 'total',case when k='exam' and (w).done then (w).total end,
 'notes',case when k='exam' and (w).done then coalesce((
    select jsonb_agg(case when x.j->>'type'='speaking' then (x.j-'reason')||jsonb_build_object('reason','口語由老師評閱後提供回饋。') else x.j end order by x.n)
    from pg_catalog.jsonb_array_elements(case when jsonb_typeof((w).details)='array' then (w).details else '[]'::jsonb end) with ordinality x(j,n)
   ),'[]'::jsonb) else '[]'::jsonb end,
 'feedback',case when (w).done then (w).feedback end
)
$fn$;
revoke all on function huayu_launch.attempt_result(huayu_launch.work,text) from public,anon,authenticated;

create or replace function public.huayu_launch_exam_forward(
 p_action text,p_token text,p_work uuid,p_index integer default null,p_choice integer default null,p_clip text default null
)
returns jsonb language plpgsql security definer set search_path=''
as $fn$
declare
 me uuid:=auth.uid(); l huayu_launch.links; w huayu_launch.work; state huayu_launch.exam_forward_state;
 bank jsonb; q jsonb; n integer; fingerprint text; saved jsonb; speaking_count integer; raw bytea; mime text;
begin
 if me is null or p_work is null then raise exception 'Assessment unavailable' using errcode='42501';end if;
 if p_action is null or p_action not in ('state','commit','submit') then raise exception 'Unknown assessment action' using errcode='22023';end if;
 if (huayu_launch.entry(p_token,me)).id is null then raise exception 'Assessment unavailable' using errcode='42501';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text,83));
 l:=huayu_launch.entry(p_token,me);
 if l.id is null or l.kind<>'exam' then raise exception 'Assessment unavailable' using errcode='42501';end if;
 select z.* into w from huayu_launch.work z where z.id=p_work and z.link=l.id and z.student=me for update;
 if w.id is null then raise exception 'Assessment unavailable' using errcode='42501';end if;
 if w.done then
  if p_action='commit' then raise exception 'Assessment already submitted' using errcode='55000';end if;
  return huayu_launch.attempt_result(w,'exam');
 end if;
 select u.data->'exam' into bank from huayu_launch.units u where u.id=l.unit and u.owner=l.owner;
 if jsonb_typeof(bank) is distinct from 'array' then raise exception 'Assessment unavailable' using errcode='42501';end if;
 n:=jsonb_array_length(bank);
 if n not between 1 and 12 then raise exception 'Only classroom short assessments are supported' using errcode='22023';end if;
 fingerprint:=md5(bank::text);
 insert into huayu_launch.exam_forward_state(work_id,bank_fingerprint) values(w.id,fingerprint) on conflict(work_id) do nothing;
 select x.* into state from huayu_launch.exam_forward_state x where x.work_id=w.id for update;
 if state.bank_fingerprint<>fingerprint then raise exception 'Assessment changed; contact your teacher' using errcode='55000';end if;
 if p_action='submit' then
  if state.next_index<>n then raise exception 'Assessment incomplete' using errcode='55000';end if;
  saved:=huayu_launch.attempt_apply(p_token,p_work,n,true,state.answers,state.voice,false);
  if not coalesce((saved->>'done')::boolean,false) then raise exception 'Assessment was not submitted' using errcode='55000';end if;
  -- Existing work.voice and item_choices now hold the graded immutable result.
  delete from huayu_launch.exam_forward_state where work_id=w.id;
  return saved;
 end if;
 if p_action='commit' then
  if p_index is null or p_index not between 0 and n-1 then raise exception 'Invalid question number' using errcode='22023';end if;
  if p_index<>state.next_index then
   -- A response retried after a lost network receipt never overwrites an answer.
   if p_index=state.next_index-1 and ((p_clip is null and p_choice is not null and state.answers->p_index::text=to_jsonb(p_choice))
    or (p_choice is null and p_clip is not null and state.voice->>p_index::text=p_clip)) then
    return jsonb_build_object('ok',true,'done',false,'work_id',w.id,'next_index',state.next_index,'total',n,'ready',state.next_index=n);
   end if;
   raise exception 'Only the current question may be answered' using errcode='55000';
  end if;
  q:=bank->p_index;
  if q->>'type'='speaking' then
   if p_choice is not null or p_clip is null or length(p_clip)>460040 or not coalesce(huayu_launch.audio(p_clip),false)
    or p_clip !~ '^data:audio/(mpeg|webm|mp4|ogg|wav|x-wav);base64,[A-Za-z0-9+/]+={0,2}$'
   then raise exception 'Invalid recording' using errcode='22023';end if;
   mime:=split_part(split_part(p_clip,';',1),':',2);
   begin raw:=decode(split_part(p_clip,',',2),'base64');exception when data_exception then raise exception 'Invalid recording' using errcode='22023';end;
   select count(*) into speaking_count from pg_catalog.jsonb_array_elements(bank) x(q0) where x.q0->>'type'='speaking';
   -- Preserve room for each remaining recording within the legacy final receipt cap.
   if octet_length(raw) not between 16 and least(345000,440000/greatest(speaking_count,1)) then
    raise exception 'Recording is too large for this assessment' using errcode='22023';
   end if;
   if not(case mime
    when 'audio/webm' then substring(raw from 1 for 4)=decode('1a45dfa3','hex')
    when 'audio/mp4' then substring(raw from 5 for 4)=convert_to('ftyp','UTF8')
    when 'audio/ogg' then substring(raw from 1 for 4)=convert_to('OggS','UTF8')
    when 'audio/mpeg' then substring(raw from 1 for 3)=convert_to('ID3','UTF8') or (get_byte(raw,0)=255 and (get_byte(raw,1)&224)=224)
    else substring(raw from 1 for 4)=convert_to('RIFF','UTF8') and substring(raw from 9 for 4)=convert_to('WAVE','UTF8') end)
   then raise exception 'Invalid recording' using errcode='22023';end if;
   state.voice:=state.voice||jsonb_build_object(p_index::text,p_clip);
  elsif q->>'type' in ('reading','listening') and jsonb_typeof(q->'options')='array' then
   if p_clip is not null or p_choice is null or p_choice<0 or p_choice>=jsonb_array_length(q->'options') or p_choice>4 then
    raise exception 'Invalid answer' using errcode='22023';
   end if;
   state.answers:=state.answers||jsonb_build_object(p_index::text,p_choice);
  else raise exception 'Invalid assessment item' using errcode='22023';end if;
  state.next_index:=state.next_index+1;
  update huayu_launch.exam_forward_state x set next_index=state.next_index,answers=state.answers,voice=state.voice where x.work_id=w.id;
  update huayu_launch.work x set step=least(n,state.next_index+1),updated=now() where x.id=w.id;
 end if;
 return jsonb_build_object('ok',true,'done',false,'work_id',w.id,'next_index',state.next_index,'total',n,'ready',state.next_index=n);
end
$fn$;
revoke all on function public.huayu_launch_exam_forward(text,text,uuid,integer,integer,text) from public,anon,authenticated;
grant execute on function public.huayu_launch_exam_forward(text,text,uuid,integer,integer,text) to authenticated;

-- Retain old URLs and submitted receipts. Once a session adopts the new route
-- or release is enforced, old JavaScript cannot overwrite or submit its answers.
create or replace function huayu_launch.exam_guard_legacy(
 p_token text,p_work uuid,p_step integer,p_done boolean,p_answers jsonb,p_voice jsonb,p_legacy boolean
)
returns jsonb language plpgsql security definer set search_path=''
as $fn$
declare l huayu_launch.links;w huayu_launch.work;me uuid:=auth.uid(); enforced boolean;
begin
 l:=huayu_launch.entry(p_token,me);
 if l.id is null then return null;end if;
 if l.kind='exam' then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text,83));
  l:=huayu_launch.entry(p_token,me);
  if l.id is null then return null;end if;
  select x.* into w from huayu_launch.work x where x.link=l.id and x.student=me
   and ((p_legacy and x.attempt_no=1) or (not p_legacy and x.id=p_work));
  if w.done then return huayu_launch.attempt_result(w,'exam');end if;
  select t.enforced into enforced from huayu_launch.exam_forward_release t where t.singleton;
  if coalesce(enforced,true) or exists(select 1 from huayu_launch.exam_forward_state s where s.work_id=w.id) then
   raise exception 'Use the updated assessment page' using errcode='55000';
  end if;
 end if;
 return huayu_launch.attempt_apply(p_token,p_work,p_step,p_done,p_answers,p_voice,p_legacy);
end
$fn$;
revoke all on function huayu_launch.exam_guard_legacy(text,uuid,integer,boolean,jsonb,jsonb,boolean) from public,anon,authenticated;
create or replace function public.huayu_launch_attempt_progress(p_token text,p_work uuid,p_step integer,p_done boolean,p_answers jsonb default null,p_voice jsonb default null)
returns jsonb language sql security definer set search_path=''
as $fn$ select huayu_launch.exam_guard_legacy(p_token,p_work,p_step,p_done,p_answers,p_voice,false) $fn$;
create or replace function public.huayu_launch_progress(p_token text,p_step integer,p_done boolean,p_answers jsonb default null,p_voice jsonb default null)
returns jsonb language sql security definer set search_path=''
as $fn$ select huayu_launch.exam_guard_legacy(p_token,null,p_step,p_done,p_answers,p_voice,true) $fn$;
create or replace function public.huayu_launch_progress_with_choices(p_token text,p_step integer,p_done boolean,p_answers jsonb default null,p_voice jsonb default null)
returns jsonb language sql security definer set search_path=''
as $fn$ select huayu_launch.exam_guard_legacy(p_token,null,p_step,p_done,p_answers,p_voice,true) $fn$;
commit;
