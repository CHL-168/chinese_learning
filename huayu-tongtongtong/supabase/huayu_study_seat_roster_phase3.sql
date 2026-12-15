-- Minimal teacher-only seat lookup. Does not return learner IDs or any tokens.
begin;
create or replace function public.huayu_launch_seat_roster_by_class(p_class uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare me uuid:=auth.uid(); rows jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false)
    or not exists(select 1 from huayu_launch.history_classes c where c.id=p_class and c.owner=me)
  then raise exception 'Class roster is not available' using errcode='42501';end if;
 select coalesce(jsonb_agg(jsonb_build_object('code',l.code,'seat',s.seat) order by s.seat::integer),'[]'::jsonb) into rows
  from huayu_launch.seat_roster s join huayu_launch.learners l on l.id=s.student and l.owner=me and l.enabled where s.class=p_class;
 return jsonb_build_object('ok',true,'rows',rows);
end
$$;
revoke all on function public.huayu_launch_seat_roster_by_class(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_seat_roster_by_class(uuid) to authenticated;
commit;
notify pgrst,'reload schema';
