-- Only valid before any new alias or account action. After use, pause feature
-- and leave the new scope guard, learner UIDs and work intact.
begin;
do $guard$
declare b huayu_fixed.entry_backup;
begin
 if exists(select from huayu_fixed.log) or exists(select from huayu_fixed.alias)
  or exists(select from huayu_fixed.reserve) or exists(select from huayu_fixed.identity) then
  raise exception 'Fixed account actions exist. Use pause; do not weaken the roster gate.';
 end if;
 select * into strict b from huayu_fixed.entry_backup where copy=1;
 if md5(pg_get_functiondef('huayu_launch.entry(text,uuid)'::regprocedure)) is distinct from b.candidate_md5
 then raise exception 'Entry changed after installation; inspect it before rollback';end if;
 execute b.definition;
end $guard$;
drop trigger huayu_fixed_reserved_seat on huayu_launch.seat_roster;
drop function public.huayu_launch_fixed_roster(uuid,text,text,text,int),
 public.huayu_launch_fixed_finish(uuid,boolean),public.huayu_launch_fixed_pending_auth(uuid),
 public.huayu_launch_fixed_invite(uuid);
drop schema huayu_fixed cascade; -- Only the unused feature's new private objects.
notify pgrst,'reload schema';
commit;
