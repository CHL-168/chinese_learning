-- Assessment results are answers and scores; self-study formative feedback is unchanged.
-- Patch the deployed definitions (including prior media/timing guards), not historical copies.
-- Existing attempts, notes, choices, recordings and review rows are not rewritten.
begin;
do $p$
declare src text; old text; replacement text; patched text;
begin
 src:=pg_get_functiondef('public.huayu_launch_item_review(text,text,uuid,integer,text,text,integer)'::regprocedure);
 if position('Exam score-only review' in src)=0 then
  old:=$a$if length(coalesce(btrim(p_feedback),'')) not between 1 and 500 then raise exception 'Feedback must have 1 to 500 characters' using errcode='22023';end if;$a$;
  replacement:=$b$-- Exam score-only review: no manual feedback on automatically graded questions.
 if l.kind='exam' then
  if coalesce(q->>'type','')<>'speaking' or not coalesce(huayu_launch.audio(w.voice->>p_index::text),false) then
   raise exception 'Submitted speaking response required' using errcode='42501';end if;
  if p_score is null or p_score not between 0 and 3 then
   raise exception 'Speaking score required (0–3)' using errcode='22023';end if;
  if length(coalesce(btrim(p_feedback),''))>500 then raise exception 'Optional comment exceeds 500 characters' using errcode='22023';end if;
  p_feedback:=coalesce(btrim(p_feedback),'');
 elsif length(coalesce(btrim(p_feedback),'')) not between 1 and 500 then
  raise exception 'Feedback must have 1 to 500 characters' using errcode='22023';
 end if;$b$;
  if length(src)-length(replace(src,old,''))<>length(old) or position('written_response' in src)=0 then
   raise exception 'Unexpected item_review source; no changes made';end if;
  patched:=replace(src,old,replacement);
  execute patched;
 end if;
 src:=pg_get_functiondef('public.huayu_launch_publish_feedback_batch(uuid,jsonb)'::regprocedure);
 if position('Exam score-only batch' in src)=0 then
  old:=$a$and f.published_at is null and nullif(btrim(f.draft_feedback),'') is not null
 and f.draft_feedback=t.feedback and f.draft_score is not distinct from t.score
 and (li.kind='exam' or f.media is not null or nullif(btrim(f.written_response),'') is not null);$a$;
  replacement:=$b$and f.published_at is null
 and f.draft_feedback is not distinct from t.feedback and f.draft_score is not distinct from t.score
 -- Exam score-only batch; keep atomic exact draft validation for both kinds.
 and ((li.kind='study' and nullif(btrim(f.draft_feedback),'') is not null
          and (f.media is not null or nullif(btrim(f.written_response),'') is not null))
      or (li.kind='exam' and bank->f.item_idx->>'type'='speaking'
          and f.draft_score between 0 and 3
          and coalesce(huayu_launch.audio(wi.voice->>f.item_idx::text),false)));$b$;
  if length(src)-length(replace(src,old,''))<>length(old) then
   raise exception 'Unexpected batch review source; no changes made';end if;
  execute replace(src,old,replacement);
 end if;
 src:=pg_get_functiondef('huayu_launch.attempt_result(huayu_launch.work,text)'::regprocedure);
 if position('selectedIndex' in src)=0 then
  old:=$a$select jsonb_agg(case when x.j->>'type'='speaking' then (x.j-'reason')||jsonb_build_object('reason','口語由老師評閱後提供回饋。') else x.j end order by x.n)
    from pg_catalog.jsonb_array_elements(case when jsonb_typeof((w).details)='array' then (w).details else '[]'::jsonb end) with ordinality x(j,n)$a$;
  replacement:=$b$select jsonb_agg(case when x.j->>'type'='speaking' then x.j-'reason'
          else (x.j-'reason')||jsonb_build_object(
            'selected',case when c.choice is not null then u.data->'exam'->((x.n-1)::int)->'options'->c.choice else x.j->'selected' end,
            'selectedIndex',c.choice,
            'correctIndex',case when (u.data->'exam'->((x.n-1)::int)->>'answer')~'^[0-5]$' then (u.data->'exam'->((x.n-1)::int)->>'answer')::int end,
            'answered',case when c.choice is not null then true when jsonb_typeof(x.j->'answered')='boolean' then (x.j->>'answered')::boolean end)
          end order by x.n)
    from pg_catalog.jsonb_array_elements(case when jsonb_typeof((w).details)='array' then (w).details else '[]'::jsonb end) with ordinality x(j,n)
    left join huayu_launch.item_choices c on c.work_id=(w).id and c.idx=x.n-1
    left join huayu_launch.links l on l.id=(w).link and l.kind='exam'
    left join huayu_launch.units u on u.id=l.unit and u.owner=l.owner$b$;
  if length(src)-length(replace(src,old,''))<>length(old) then
   raise exception 'Unexpected receipt source; no changes made';end if;
  execute replace(src,old,replacement);
 end if;
end
$p$;
commit;
notify pgrst,'reload schema';
