begin;
create or replace function public.huayu_launch_rate_status()
returns jsonb language plpgsql stable security definer set search_path=''
as $f$
declare me uuid:=auth.uid(); own_count integer; total_count integer; cool integer; first_at timestamptz; earliest_site timestamptz;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception 'Teacher required' using errcode='42501';end if;
 select count(*) filter(where owner=me),count(*),min(created) filter(where owner=me),min(created),
   greatest(0,coalesce(ceil(1000*extract(epoch from(max(created) filter(where owner=me)+interval '2 seconds'-now())))::int,0))
 into own_count,total_count,first_at,earliest_site,cool from huayu_launch.limits where created>now()-interval '1 day';
 return jsonb_build_object('teacher',own_count,'teacher_limit',500,'site',total_count,'site_limit',3000,'cooldown_ms',least(cool,2500),
    'teacher_next',case when own_count>=500 then first_at+interval '1 day' end,
    'site_next',case when total_count>=3000 then earliest_site+interval '1 day' end);
end
$f$;
revoke all on function public.huayu_launch_rate_status() from public,anon,authenticated;
grant execute on function public.huayu_launch_rate_status() to authenticated;
commit;
notify pgrst,'reload schema';
