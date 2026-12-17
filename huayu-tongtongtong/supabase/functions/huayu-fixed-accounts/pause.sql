-- No historical users or work are modified. Pre-existing fixed and legacy
-- passwords continue opening previously approved active links.
begin;
revoke execute on function public.huayu_launch_fixed_roster(uuid,text,text,text,int),
 public.huayu_launch_fixed_invite(uuid) from authenticated;
revoke execute on function public.huayu_launch_fixed_finish(uuid,boolean),
 public.huayu_launch_fixed_pending_auth(uuid) from service_role;
notify pgrst,'reload schema';
commit;
