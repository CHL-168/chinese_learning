begin;
-- New teacher-issued deck shares persist until stopped; legacy shares retain their original time limit.
-- Learner reads continue to use the existing authenticated, class-bound presenter RPC.
create table if not exists huayu_launch.persistent_deck_tokens(
 share_id uuid primary key references huayu_launch.class_question_shares(id) on delete cascade,
 token text not null unique check(token ~ '^[a-f0-9]{64}$')
);
alter table huayu_launch.persistent_deck_tokens enable row level security;
revoke all on huayu_launch.persistent_deck_tokens from public,anon,authenticated;
create or replace function public.huayu_launch_deck_share_manage(
 p_action text,p_unit uuid,p_class uuid default null
) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare me uuid:=auth.uid(); bank jsonb; sh huayu_launch.class_question_shares; raw text;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then raise exception 'Teacher only' using errcode='42501';end if;
 select u.data->'slides' into bank from huayu_launch.units u where u.id=p_unit and u.owner=me;
 if jsonb_typeof(bank) is distinct from 'array' or jsonb_array_length(bank) not between 1 and 150 then
  raise exception 'Approved lesson required' using errcode='55000';
 end if;
 if p_action='list' then
  return jsonb_build_object('ok',true,'shares',(
   select coalesce(jsonb_agg(to_jsonb(x) order by x.created desc),'[]'::jsonb)
   from (select z.id,c.label class_label,z.created,z.closed,
    case when isfinite(z.expires) then z.expires end expires,
    not isfinite(z.expires) persistent,
    case when not z.closed then k.token end token
    from huayu_launch.class_question_shares z join huayu_launch.history_classes c on c.id=z.class and c.owner=me
    left join huayu_launch.persistent_deck_tokens k on k.share_id=z.id
    where z.unit=p_unit and z.owner=me and (not z.closed or z.created>now()-interval '30 days') order by z.created desc) x));
 end if;
 if p_action is distinct from 'issue' then raise exception 'Unknown action' using errcode='22023';end if;
 if not exists(select 1 from huayu_launch.history_classes c where c.id=p_class and c.owner=me) then
  raise exception 'Class is not available' using errcode='42501';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(me::text,115));
 perform pg_advisory_xact_lock(hashtextextended('huayu-archive-version:'||p_unit::text,0));
 if exists(select 1 from huayu_launch.teacher_archived_versions r where r.unit=p_unit) then
  raise exception 'This course is archived' using errcode='55000';
 end if;
 select z.* into sh from huayu_launch.class_question_shares z
 join huayu_launch.persistent_deck_tokens k on k.share_id=z.id
 where z.unit=p_unit and z.class=p_class and z.owner=me and not z.closed order by z.created desc limit 1 for update of z;
 if sh.id is not null then
  select k.token into raw from huayu_launch.persistent_deck_tokens k where k.share_id=sh.id;
  return jsonb_build_object('ok',true,'id',sh.id,'token',raw);
 end if;
 if (select count(*) from huayu_launch.class_question_shares z where z.owner=me and z.created>now()-interval '1 day')>=30 then
  raise exception 'Share limit for today' using errcode='54000';
 end if;
 raw:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 insert into huayu_launch.class_question_shares(owner,unit,class,token_hash,expires)
 values(me,p_unit,p_class,sha256(convert_to(raw,'UTF8')),'infinity'::timestamptz) returning * into sh;
 insert into huayu_launch.persistent_deck_tokens(share_id,token) values(sh.id,raw);
 return jsonb_build_object('ok',true,'id',sh.id,'token',raw);
end
$fn$;
revoke all on function public.huayu_launch_deck_share_manage(text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_deck_share_manage(text,uuid,uuid) to authenticated;
commit;
notify pgrst,'reload schema';
