begin;
update huayu_launch.exam_forward_release set enforced=true where singleton;
do $verify$
begin
 if not coalesce((select enforced from huayu_launch.exam_forward_release where singleton),false) then
  raise exception 'Forward-only exam release not activated';
 end if;
end
$verify$;
commit;
