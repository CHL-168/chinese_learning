begin;

-- Existing invite tokens remain hashed in links. Retain only tokens generated
-- by this issuer so the authenticated owner can redisplay an active QR.
create table if not exists huayu_launch.class_invite_tokens (
  link uuid primary key references huayu_launch.links(id) on delete cascade,
  token text not null check (token ~ '^[0-9a-f]{64}$')
);
alter table huayu_launch.class_invite_tokens enable row level security;
revoke all on huayu_launch.class_invite_tokens from public,anon,authenticated;

create or replace function public.huayu_launch_publish_class(
 p_class uuid,p_unit uuid,p_kind text
) returns jsonb language plpgsql security definer
set search_path=pg_catalog,public
as $fn$
declare
 me uuid:=auth.uid();
 ident uuid;
 tok text;
 made jsonb;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false)
    or p_kind is null or p_kind not in ('study','exam')
    or not exists(select 1 from huayu_launch.units u where u.id=p_unit and u.owner=me)
    or not exists(select 1 from huayu_launch.history_classes c where c.id=p_class and c.owner=me)
 then
  raise exception 'Class or approved lesson not available' using errcode='42501';
 end if;
 -- Same lock as the base issuer; concurrent classroom issuance, and old
 -- unassigned issuance using the same base function, cannot race this check.
 perform pg_advisory_xact_lock(hashtextextended(me::text,93));
 select l.id into ident
 from huayu_launch.links l join huayu_launch.history_link_classes a on a.link=l.id
 where l.owner=me and l.unit=p_unit and l.kind=p_kind and a.class=p_class
   and l.closed is false and l.expires>now()
 order by l.expires desc,l.id limit 1;
 if ident is not null then
  select i.token into tok from huayu_launch.class_invite_tokens i where i.link=ident;
  return jsonb_build_object('id',ident,'token',tok,'existing',true);
 end if;

 made:=public.huayu_launch_publish(p_unit,p_kind);
 ident:=(made->>'id')::uuid;
 tok:=made->>'token';
 if ident is null or tok is null or tok !~ '^[0-9a-f]{64}$'
    or not exists(select 1 from huayu_launch.links l where l.id=ident and l.owner=me and l.unit=p_unit and l.kind=p_kind)
 then
  raise exception 'Could not confirm class invitation';
 end if;
 insert into huayu_launch.history_link_classes(link,class) values(ident,p_class);
 insert into huayu_launch.class_invite_tokens(link,token) values(ident,tok);
 return jsonb_build_object('id',ident,'token',tok,'existing',false);
end
$fn$;
revoke all on function public.huayu_launch_publish_class(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.huayu_launch_publish_class(uuid,uuid,text) to authenticated;

create or replace function public.huayu_launch_class_invite(p_link uuid)
returns jsonb language plpgsql stable security definer
set search_path=pg_catalog,public
as $fn$
declare
 me uuid:=auth.uid();
 tok text;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
  raise exception 'Teacher access required' using errcode='42501';
 end if;
 select i.token into tok
 from huayu_launch.links l join huayu_launch.class_invite_tokens i on i.link=l.id
 where l.id=p_link and l.owner=me and l.closed is false and l.expires>now();
 return jsonb_build_object('available',tok is not null,'token',tok);
end
$fn$;
revoke all on function public.huayu_launch_class_invite(uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_class_invite(uuid) to authenticated;

-- All current activities plus a bounded archive for the issuer only.
-- Keep invitation token values out of the list response.
create or replace function public.huayu_launch_class_links()
returns jsonb language plpgsql stable security definer
set search_path=pg_catalog,public
as $fn$
declare
 me uuid:=auth.uid();
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
  raise exception 'Teacher access required' using errcode='42501';
 end if;
 return jsonb_build_object('links',(select coalesce(jsonb_agg(to_jsonb(x) order by x.closed,x.expires desc,x.id),'[]'::jsonb) from (
  select l.id,l.kind,l.unit unit_id,u.title,c.id class_id,l.expires,
         (coalesce(l.closed,false) or l.expires<=now()) closed,
         (l.expires<=now() and not coalesce(l.closed,false)) expired,
         (i.link is not null and l.closed is false and l.expires>now()) shareable
  from huayu_launch.links l
  join huayu_launch.units u on u.id=l.unit and u.owner=me
  left join huayu_launch.history_link_classes a on a.link=l.id
  left join huayu_launch.history_classes c on c.id=a.class and c.owner=me
  left join huayu_launch.class_invite_tokens i on i.link=l.id
  where l.owner=me
  order by (coalesce(l.closed,false) or l.expires<=now()),l.expires desc,l.id limit 150
 ) x));
end
$fn$;
revoke all on function public.huayu_launch_class_links() from public,anon,authenticated;
grant execute on function public.huayu_launch_class_links() to authenticated;

commit;
