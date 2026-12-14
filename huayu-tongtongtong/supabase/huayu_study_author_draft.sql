begin;

-- One private study editor draft per owner and base unit. A null base maps to a
-- separate personal slot for a unit not yet approved, never to a release.
create table if not exists huayu_launch.study_private_draft (
 owner uuid not null,
 scope uuid not null,
 data jsonb not null,
 updated timestamptz not null default now(),
 primary key(owner,scope)
);
alter table huayu_launch.study_private_draft enable row level security;
revoke all on table huayu_launch.study_private_draft from public,anon,authenticated;

create or replace function public.huayu_launch_study_draft(p_action text,p_course uuid,p_items jsonb default null)
returns jsonb language plpgsql security definer
set search_path=pg_catalog,public as $fn$
declare
 me uuid := auth.uid();
 slot uuid := coalesce(p_course,'00000000-0000-0000-0000-000000000000'::uuid);
 d jsonb;
 at_time timestamptz;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
   return jsonb_build_object('ok',false);
 end if;
 if p_course is not null and not exists(select 1 from huayu_launch.units u where u.id=p_course and u.owner=me) then
   return jsonb_build_object('ok',false);
 end if;
 if p_action='save' then
   if jsonb_typeof(p_items) is distinct from 'array' or octet_length(p_items::text)>1850000 then return jsonb_build_object('ok',false);end if;
   if jsonb_array_length(p_items) not between 1 and 50 or exists(
     select 1 from jsonb_array_elements(p_items) v where jsonb_typeof(v) is distinct from 'object'
   ) then return jsonb_build_object('ok',false);end if;
   insert into huayu_launch.study_private_draft(owner,scope,data,updated) values(me,slot,p_items,now())
   on conflict(owner,scope) do update set data=excluded.data,updated=excluded.updated returning updated into at_time;
   return jsonb_build_object('ok',true,'updated',at_time);
 elsif p_action='load' then
   select x.data,x.updated into d,at_time from huayu_launch.study_private_draft x where x.owner=me and x.scope=slot;
   return jsonb_build_object('ok',true,'items',d,'updated',at_time);
 end if;
 return jsonb_build_object('ok',false);
end
$fn$;
revoke all on function public.huayu_launch_study_draft(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_study_draft(text,uuid,jsonb) to authenticated;
commit;
notify pgrst,'reload schema';
