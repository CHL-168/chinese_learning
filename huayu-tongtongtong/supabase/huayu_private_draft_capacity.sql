-- Increase independent teacher-private study, assessment and paper drafts only.
-- No table rewrites; retain ownership, revisions, item caps, and publication/approval limits.
begin;
do $private_draft_limits$
declare
 signature text;
 definition text;
 prior text;
 updated text;
 old_size integer;
 payload text;
begin
 for signature,old_size,payload in values
  ('public.huayu_launch_study_draft(text,uuid,jsonb)',1850000,'p_items'),
  ('public.huayu_launch_exam_draft(text,uuid,integer,jsonb)',2050000,'p_data'),
  ('public.huayu_launch_exam_paper_draft(text,uuid,text,integer,jsonb)',2050000,'p_data')
 loop
  definition:=pg_get_functiondef(to_regprocedure(signature));
  prior:='octet_length('||payload||'::text)>'||old_size::text;
  updated:='octet_length('||payload||'::text)>20000000';
  if definition is null then
   raise exception 'Private draft capacity migration: missing %',signature;
  end if;
  if (length(definition)-length(replace(definition,updated,'')))/length(updated)=1
      and position(prior in definition)=0 then
   continue; -- Already applied.
  end if;
  if (length(definition)-length(replace(definition,prior,'')))/length(prior)<>1
      or position(updated in definition)>0 then
   raise exception 'Private draft capacity migration: unexpected guard in %; review before changing it',signature;
  end if;
  execute replace(definition,prior,updated);
 end loop;
end
$private_draft_limits$;
notify pgrst,'reload schema';
commit;
