-- R98: post-submission learning receipts and longer classroom speaking.
-- Apply after exam_score_only, whole_paper, timed_assessment and listening_twice.
-- No data rewrites, new public RPCs, expanded media grants or answer leakage.
-- Keep exact deployed functions and their ownership/timing/playback safeguards.
begin;
do $r98$
declare src text; old text; replacement text;
begin
 src:=pg_get_functiondef('huayu_launch.attempt_result(huayu_launch.work,text)'::regprocedure);
 if position('R98 approved question review' in src)=0 then
  if position('selectedIndex' in src)=0 or position('timedEnd' in src)=0 or
     position('left join huayu_launch.units u on u.id=l.unit and u.owner=l.owner' in src)=0
  then raise exception 'Unexpected receipt definition; R98 not applied';end if;
  old:=$a$select jsonb_agg(case when x.j->>'type'='speaking'$a$;
  replacement:=$b$select jsonb_agg((case when x.j->>'type'='speaking'$b$;
  if length(src)-length(replace(src,old,''))<>length(old) then
   raise exception 'Unexpected receipt start; R98 not applied';end if;
  src:=replace(src,old,replacement);
  old:=$a$end order by x.n)$a$;
  replacement:=$b$end) ||
          -- R98 approved question review: gated by outer completed-exam CASE.
          -- The bank has the exact released version; never return authorNotes,
          -- IDs, credentials, raw audio/video or speaking answer/reason.
          case when (u.data->'exam'->((x.n-1)::int)->>'type')=x.j->>'type'
           and (x.j->>'type'='speaking' or
                (case when (u.data->'exam'->((x.n-1)::int)->>'answer')~'^[0-5]$'
                       then (u.data->'exam'->((x.n-1)::int)->'options'->((u.data->'exam'->((x.n-1)::int)->>'answer')::int))=x.j->'correct'
                       else false end))
          then jsonb_build_object('review',jsonb_strip_nulls(jsonb_build_object(
           'prompt',u.data->'exam'->((x.n-1)::int)->'prompt',
           'stimulus',case when u.data->'exam'->((x.n-1)::int)->>'tocflType' is distinct from 'a-speak-video'
                       then u.data->'exam'->((x.n-1)::int)->'stimulus' end,
           'options',case when x.j->>'type'<>'speaking' then u.data->'exam'->((x.n-1)::int)->'options' end,
           'reason',case when x.j->>'type'<>'speaking' then coalesce(nullif(x.j->>'reason',''),u.data->'exam'->((x.n-1)::int)->>'reason') end
          ))) else '{}'::jsonb end order by x.n)$b$;
  if length(src)-length(replace(src,old,''))<>length(old) or position('k=''exam'' and (w).done' in src)=0 then
   raise exception 'Unexpected receipt end; R98 not applied';end if;
  execute replace(src,old,replacement);
 end if;
 -- Release metadata provides the teacher's explicitly chosen level. Keep
 -- whole-paper placeholders type-only; add subtype to short speaking only.
 src:=pg_get_functiondef('public.huayu_launch_open(text)'::regprocedure);
 if position('R98 speaking level metadata' in src)=0 then
  old:=$a$'kind',l.kind,'examTimeMinutes'$a$;
  replacement:=$b$'kind',l.kind,
   -- R98 speaking level metadata: no exam answers, scripts or media identifiers
   'level',case when l.kind='exam' then u.data->>'level' end,'examTimeMinutes'$b$;
  if length(src)-length(replace(src,old,''))<>length(old) then
   raise exception 'Unexpected learner open; R98 not applied';end if;
  src:=replace(src,old,replacement);
  old:=$a$else jsonb_build_object('type',v->>'type','prompt'$a$;
  replacement:=$b$else jsonb_build_object('type',v->>'type','tocflType',case when v->>'type'='speaking' then v->>'tocflType' end,'prompt'$b$;
  if length(src)-length(replace(src,old,''))<>length(old) then
   raise exception 'Unexpected short speaking item; R98 not applied';end if;
  execute replace(src,old,replacement);
 end if;
  src:=pg_get_functiondef('public.huayu_launch_exam_forward(text,text,uuid,integer,integer,text)'::regprocedure);
 if position('2000000/greatest(speaking_count,1)' in src)=0 then
  old:='least(345000,440000/greatest(speaking_count,1))';
  if length(src)-length(replace(src,old,''))<>length(old) then
    raise exception 'Unexpected recording cap; R98 not applied';end if;
  execute replace(src,old,'least(345000,2000000/greatest(speaking_count,1))');
 end if;
 src:=pg_get_functiondef('huayu_launch.attempt_apply(text,uuid,integer,boolean,jsonb,jsonb,boolean)'::regprocedure);
 if position('pg_catalog.pg_column_size(p_voice)>3000000' in src)=0 then
  old:='pg_catalog.pg_column_size(p_voice)>600000';
  if length(src)-length(replace(src,old,''))<>length(old) or position('20000000' in src)=0 then
    raise exception 'Unexpected final receipt cap; R98 not applied';end if;
  -- 2 MB raw recordings -> ~2.67 MB Base64; retain 345 KB per clip and
  -- existing 20 MB per-learner historical storage limit.
  execute replace(src,old,'pg_catalog.pg_column_size(p_voice)>3000000');
 end if;
end
$r98$;
commit;
notify pgrst,'reload schema';
