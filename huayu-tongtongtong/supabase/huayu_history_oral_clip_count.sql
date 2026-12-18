-- Count actual submitted oral recordings instead of looking for them in study media.
-- This updates an aggregate only. It does not change any attempt, audio or feedback.
-- Deploy after huayu_study_responses_phase4.sql.
begin;
do $clip_count$
declare
  signature regprocedure := 'public.huayu_launch_item_review(text,text,uuid,integer,text,text,integer)'::regprocedure;
  src text := pg_get_functiondef(signature);
  old_expr constant text := '(select count(*) from huayu_launch.item_reviews r where r.work_id=x.id and r.media is not null) clip_count,';
  new_expr constant text := $with_exam$case when x.kind='exam' and x.done then
      (select count(*) from jsonb_array_elements(x.bank) with ordinality t(q,idx)
       where t.q->>'type'='speaking' and huayu_launch.audio(x.voice->>((t.idx-1)::text)))
     when x.kind='study' then
      (select count(*) from huayu_launch.item_reviews r where r.work_id=x.id and r.media is not null)
     else 0 end clip_count,$with_exam$;
begin
 if position(new_expr in src)>0 then return; end if;
 if (length(src)-length(replace(src,old_expr,'')))<>length(old_expr)
    or position('pending_study_clips' in src)=0
    or position('x.voice->>((t.idx-1)::text)' in src)=0 then
   raise exception 'Unexpected teacher clip count source; no changes made.';
 end if;
 execute replace(src,old_expr,new_expr);
end
$clip_count$;
commit;
