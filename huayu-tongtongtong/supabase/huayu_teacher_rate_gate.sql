-- Match the verified production shared rolling-window teacher policy (2026-12-26).
-- Preserves existing table, privileges, role checks, cooldown, and class-size rules.
begin;
CREATE OR REPLACE FUNCTION public.huayu_launch_gate(p_mode text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=auth.uid(); n integer;
begin if not huayu_suite.is_teacher(me) or p_mode is null or p_mode not in('analyse','draft','ocr','tts','learner') then raise exception 'Teacher required' using errcode='42501';end if;
perform pg_advisory_xact_lock(hashtextextended(me::text,80));
select count(*) into n from huayu_launch.limits where owner=me and created>now()-interval '1 day';
if n>=500 or (select count(*) from huayu_launch.limits where created>now()-interval '1 day')>=3000 or exists(select 1 from huayu_launch.limits where owner=me and created>now()-interval '2 seconds') then raise exception 'Rate cap' using errcode='42501';end if;
if p_mode='learner' and (select count(*) from huayu_launch.learners where owner=me and enabled)>=30 then raise exception 'Class size limit' using errcode='42501';end if;
insert into huayu_launch.limits(owner,mode) values(me,p_mode);return true;end$function$;
commit;
