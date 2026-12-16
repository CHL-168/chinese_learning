-- Dedicated teacher-only budget for assessment voice, not text generation or self-study.
begin;
create table if not exists huayu_launch.assessment_speech_meter (
 id bigint generated always as identity primary key,
 owner uuid not null,
 created timestamptz not null default statement_timestamp(),
 units smallint not null check(units between 1 and 8)
);
create index if not exists huayu_assessment_speech_meter_created
 on huayu_launch.assessment_speech_meter(created);
alter table huayu_launch.assessment_speech_meter enable row level security;
revoke all on table huayu_launch.assessment_speech_meter from public,anon,authenticated;

create or replace function public.huayu_assessment_speech_gate(p_units integer)
returns jsonb language plpgsql security definer set search_path=''
as $f$
declare me uuid:=auth.uid(); stamp timestamptz; own_count integer; total_count integer; last_at timestamptz;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
  raise exception 'Teacher required' using errcode='42501';
 end if;
 if p_units is null or p_units not between 1 and 8 then
  raise exception 'Invalid speech unit count' using errcode='22023';
 end if;
 -- Serialize claims from all teachers so simultaneous reservations cannot overrun the site cap.
 perform pg_catalog.pg_advisory_xact_lock(924478,44210);
 stamp:=clock_timestamp();
 delete from huayu_launch.assessment_speech_meter where created<=stamp-interval '24 hours';
 select coalesce(sum(units) filter(where owner=me),0),coalesce(sum(units),0),max(created) filter(where owner=me)
 into own_count,total_count,last_at from huayu_launch.assessment_speech_meter;
 if own_count+p_units>100 then return jsonb_build_object('code','assessment_tts_teacher_limit');end if;
 if total_count+p_units>500 then return jsonb_build_object('code','assessment_tts_site_limit');end if;
 if last_at>stamp-interval '2 seconds' then return jsonb_build_object('code','assessment_tts_cooldown');end if;
 insert into huayu_launch.assessment_speech_meter(owner,created,units) values(me,stamp,p_units);
 return jsonb_build_object('ok',true);
end
$f$;
revoke all on function public.huayu_assessment_speech_gate(integer) from public,anon,authenticated;
grant execute on function public.huayu_assessment_speech_gate(integer) to authenticated;
commit;
notify pgrst,'reload schema';
