-- Optional timed classroom composite; not official TOCFL. Apply AFTER whole paper.
begin;
alter table huayu_launch.exam_forward_state add column if not exists deadline_at timestamptz;
alter table huayu_launch.work add column if not exists timed_end text;
create table if not exists huayu_launch.exam_makeup(work_id uuid primary key references huayu_launch.work(id) on delete cascade);
alter table huayu_launch.exam_makeup enable row level security;
revoke all on huayu_launch.exam_makeup from public,anon,authenticated;

-- Finalize the immutable prefix only. Never fabricate an answer/recording.
-- Called under the same student advisory lock + work lock as the forward RPC.
create or replace function huayu_launch.timed_finish(w huayu_launch.work,s huayu_launch.exam_forward_state,bank jsonb,why text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare j int; item jsonb; picked text; notes jsonb:='[]'; result_score int:=0; possible int:=0;
begin
 if w.done then return huayu_launch.attempt_result(w,'exam');end if;
 if s.work_id is distinct from w.id or s.deadline_at is null or s.bank_fingerprint is distinct from md5(bank::text) or why not in ('expired','interrupted') then raise exception 'Invalid timed assessment' using errcode='55000';end if;
 for j in 0..jsonb_array_length(bank)-1 loop
  item:=bank->j;picked:=s.answers->>j::text;
  if item->>'type'='speaking' then
   notes:=notes||jsonb_build_array(jsonb_build_object('type','speaking','answered',s.voice?j::text,'status',case when s.voice?j::text then 'pending_teacher' else 'unanswered' end));
  else
   possible:=possible+1;
   result_score:=result_score+coalesce((picked=item->>'answer')::int,0);
   notes:=notes||jsonb_build_array(jsonb_build_object('type',item->>'type','answered',picked is not null,'selected',case when picked is not null then (item->'options')->picked::int end,'correct',(item->'options')->((item->>'answer')::int),'reason',item->>'reason'));
  end if;
 end loop;
 update huayu_launch.work x set done=true,score=result_score,total=possible,details=notes,voice=s.voice,timed_end=why,attempt_submitted_at=clock_timestamp(),updated=clock_timestamp() where x.id=w.id returning x.* into w;
 insert into huayu_launch.item_choices(work_id,idx,choice) select w.id,key::int,value::text::int from jsonb_each(s.answers) on conflict(work_id,idx) do nothing;
 delete from huayu_launch.exam_forward_state where work_id=w.id;
 return huayu_launch.attempt_result(w,'exam');
end $$;
revoke all on function huayu_launch.timed_finish(huayu_launch.work,huayu_launch.exam_forward_state,jsonb,text) from public,anon,authenticated;

create or replace function public.huayu_launch_timed_makeup(p_work uuid,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); w huayu_launch.work;l huayu_launch.links;s huayu_launch.exam_forward_state;doc jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception 'Teacher required' using errcode='42501';end if;
 select x.* into w from huayu_launch.work x join huayu_launch.links y on y.id=x.link where x.id=p_work and y.owner=me and y.kind='exam';
 if w.id is null then raise exception 'Work unavailable' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(w.student::text,83));
 select x.* into w from huayu_launch.work x where x.id=p_work for update;
 select x.* into l from huayu_launch.links x where x.id=w.link and x.owner=me and x.kind='exam';
 select u.data into doc from huayu_launch.units u where u.id=l.unit and u.owner=me;
 if doc->>'examTimeMinutes' is null then return jsonb_build_object('timed',false);end if;
 if p_action='allow' then
  if not w.done then
   select x.* into s from huayu_launch.exam_forward_state x where x.work_id=w.id for update;
   if s.work_id is null then raise exception 'Timed attempt not started' using errcode='55000';end if;
   perform huayu_launch.timed_finish(w,s,doc->'exam',case when clock_timestamp()>=s.deadline_at then 'expired' else 'interrupted' end);
  end if;
  if not exists(select 1 from huayu_launch.work x where x.link=w.link and x.student=w.student and x.attempt_no>w.attempt_no) then
   insert into huayu_launch.exam_makeup(work_id) values(w.id) on conflict do nothing;
  end if;
 elsif p_action is distinct from 'state' then raise exception 'Invalid action' using errcode='22023';end if;
 return jsonb_build_object('timed',true,'allowed',exists(select 1 from huayu_launch.exam_makeup m where m.work_id=w.id),'canAllow',not exists(select 1 from huayu_launch.work x where x.link=w.link and x.student=w.student and x.attempt_no>w.attempt_no));
end $$;
revoke all on function public.huayu_launch_timed_makeup(uuid,text) from public,anon,authenticated;
grant execute on function public.huayu_launch_timed_makeup(uuid,text) to authenticated;

do $patch$
declare s text;t text;pair text[];
begin
 s:=pg_get_functiondef('public.huayu_launch_snapshot(uuid,text,jsonb)'::regprocedure);
 if position('examTimeMinutes' in s)=0 then
  t:=replace(s,$a$'examPaper','examBand','reviewPaperId'$a$,$b$'examPaper','examBand','reviewPaperId','examTimeMinutes'$b$);
  if t=s then raise exception 'Timing allowlist anchor missing';end if;
  s:=replace(t,$a$heading:=btrim(doc->>'title');$a$,$b$if doc?'examTimeMinutes' and (p_kind<>'exam' or coalesce(doc->>'examPaper','') not in ('half','review') or jsonb_typeof(doc->'examTimeMinutes')<>'number' or coalesce(doc->>'examTimeMinutes','') !~ '^[0-9]{1,3}$' or (doc->>'examTimeMinutes')::int not between 5 and 180) then raise exception 'Invalid classroom time limit' using errcode='22023';end if;
 heading:=btrim(doc->>'title');$b$);
  if s=t then raise exception 'Timing validation anchor missing';end if;execute s;
 end if;
 s:=pg_get_functiondef('huayu_launch.attempt_result(huayu_launch.work,text)'::regprocedure);
 if position('timedEnd' in s)=0 then
  t:=replace(s,$a$'feedback',case when (w).done then (w).feedback end$a$,$b$'feedback',case when (w).done then (w).feedback end,'timedEnd',(w).timed_end$b$);if t=s then raise exception 'Timing receipt anchor missing';end if;execute t;
 end if;
 s:=pg_get_functiondef('public.huayu_launch_exam_forward(text,text,uuid,integer,integer,text)'::regprocedure);
 if position('timed_finish' in s)=0 then
  t:=replace(s,$a$if p_action='submit' then$a$,$b$update huayu_launch.exam_forward_state x set deadline_at=least(x.started_at+make_interval(mins=>(u.data->>'examTimeMinutes')::int),l.expires) from huayu_launch.units u where x.work_id=w.id and x.deadline_at is null and u.id=l.unit and u.owner=l.owner and u.data?'examTimeMinutes' returning x.* into state;
 if not found then select x.* into state from huayu_launch.exam_forward_state x where x.work_id=w.id;end if;
 if state.deadline_at is not null and clock_timestamp()>=state.deadline_at then return huayu_launch.timed_finish(w,state,bank,'expired');end if;
 if p_action='submit' then$b$);if t=s then raise exception 'Timing forward anchor missing';end if;
  s:=replace(t,$a$'ready',state.next_index=n)$a$,$b$'ready',state.next_index=n,'deadlineAt',state.deadline_at,'serverNow',clock_timestamp())$b$);if s=t then raise exception 'Timing response anchor missing';end if;
  t:=replace(s,$a$state.voice:=state.voice||jsonb_build_object(p_index::text,p_clip);$a$,$b$if state.deadline_at is not null and pg_column_size(state.voice||jsonb_build_object(p_index::text,p_clip))+coalesce((select sum(pg_column_size(z.voice)) from huayu_launch.work z where z.student=me and z.done),0)>20000000 then raise exception 'Activity recording storage limit reached' using errcode='54000';end if;
   state.voice:=state.voice||jsonb_build_object(p_index::text,p_clip);$b$);if t=s then raise exception 'Timing recording quota anchor missing';end if;execute t;
 end if;
 s:=pg_get_functiondef('public.huayu_launch_exam_group(text,text,uuid,int,jsonb)'::regprocedure);
 if position('timed_finish' in s)=0 then
  t:=replace(s,$a$q:=bank->p_index;$a$,$b$if s.deadline_at is not null and clock_timestamp()>=s.deadline_at then return huayu_launch.timed_finish(w,s,bank,'expired');end if;
 q:=bank->p_index;$b$);if t=s then raise exception 'Timing group anchor missing';end if;execute t;
 end if;
 s:=pg_get_functiondef('public.huayu_launch_exam_play(text,text,uuid,int)'::regprocedure);
 if position('timed_finish' in s)=0 then
  t:=replace(s,$a$q:=bank->p_index;$a$,$b$if s.deadline_at is not null and clock_timestamp()>=s.deadline_at then return huayu_launch.timed_finish(w,s,bank,'expired');end if;
 q:=bank->p_index;$b$);if t=s then raise exception 'Timing playback anchor missing';end if;
  s:=replace(t,$a$'startedAt',s.started_at,$a$,$b$'startedAt',s.started_at,'deadlineAt',s.deadline_at,'serverNow',clock_timestamp(),$b$);if s=t then raise exception 'Timing playback response missing';end if;execute s;
 end if;
 s:=pg_get_functiondef('huayu_launch.exam_guard_legacy(text,uuid,integer,boolean,jsonb,jsonb,boolean)'::regprocedure);
 if position('examTimeMinutes' in s)=0 then
  t:=replace(s,$a$if coalesce(enforced,true) or exists$a$,$b$if coalesce(enforced,true) or exists(select 1 from huayu_launch.units u where u.id=l.unit and u.owner=l.owner and u.data?'examTimeMinutes') or exists$b$);if t=s then raise exception 'Timing legacy anchor missing';end if;execute t;
 end if;
 -- Slide aliases delegate both bucket policies to the shared grant reader. Patch that reader,
 -- not its wrapper, when the alias migration is installed (verified production definition).
 if to_regprocedure('huayu_launch.activity_media_grant_readable(text,text)') is not null then
  s:=pg_get_functiondef('huayu_launch.activity_media_grant_readable(text,text)'::regprocedure);
 else
  s:=pg_get_functiondef('huayu_launch.activity_media_readable(text)'::regprocedure);
 end if;
 if position('deadline_at' in s)=0 then
  t:=replace(s,'and x.next_index=g.q_index','and x.next_index=g.q_index and (x.deadline_at is null or x.deadline_at>clock_timestamp())');if t=s then raise exception 'Timing media policy anchor missing';end if;execute t;
 end if;
 s:=pg_get_functiondef('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)'::regprocedure);
 if position('deadline_at' in s)=0 then
  t:=replace(s,'and x.next_index=p_index','and x.next_index=p_index and (x.deadline_at is null or x.deadline_at>clock_timestamp())');if t=s then raise exception 'Timing media descriptor anchor missing';end if;execute t;
 end if;
 s:=pg_get_functiondef('public.huayu_launch_open(text)'::regprocedure);
 if position('examTimeMinutes' in s)=0 then
  t:=replace(s,$a$'examPaper',case when l.kind='exam' then u.data->>'examPaper' end,$a$,$b$'examTimeMinutes',case when l.kind='exam' then u.data->'examTimeMinutes' end,'examPaper',case when l.kind='exam' then u.data->>'examPaper' end,$b$);if t=s then raise exception 'Timing open anchor missing';end if;execute t;
 end if;
 s:=pg_get_functiondef('public.huayu_launch_attempts(text,text,uuid)'::regprocedure);
 if position('exam_makeup' in s)=0 then
  t:=replace(s,$a$if target.attempt_no>=12 then$a$,$b$if exists(select 1 from huayu_launch.units u where u.id=li.unit and u.owner=li.owner and u.data?'examTimeMinutes') and not exists(select 1 from huayu_launch.exam_makeup m where m.work_id=target.id) then raise exception 'Teacher makeup approval required' using errcode='42501';end if;
   if target.attempt_no>=12 then$b$);if t=s then raise exception 'Timing repeat anchor missing';end if;
  s:=replace(t,$a$'maximum',12)$a$,$b$'maximum',12,'timedRepeatAllowed',exists(select 1 from huayu_launch.exam_makeup m where m.work_id=current_work.id))$b$);if s=t then raise exception 'Timing repeat response missing';end if;execute s;
 end if;
end $patch$;
notify pgrst,'reload schema';
commit;
