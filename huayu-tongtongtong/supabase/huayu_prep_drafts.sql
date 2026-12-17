begin;
create table if not exists huayu_launch.teacher_prep_drafts(
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references auth.users(id) on delete cascade,
 title text not null, step smallint not null check(step between 1 and 4),
 snapshot jsonb not null, revision integer not null default 1, updated_at timestamptz not null default clock_timestamp()
);
alter table huayu_launch.teacher_prep_drafts enable row level security;
revoke all on huayu_launch.teacher_prep_drafts from public, anon, authenticated;
create index if not exists teacher_prep_drafts_owner_idx on huayu_launch.teacher_prep_drafts(owner, updated_at desc);
create or replace function public.huayu_launch_prep_drafts(p_action text,p_id uuid default null,p_revision integer default null,p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
 me uuid:=auth.uid(); saved huayu_launch.teacher_prep_drafts; answer jsonb;
 name text:=btrim(p_data->'controls'->>'title'); page smallint;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
  raise exception 'Teacher authorization required' using errcode='42501';
 end if;
 if p_action='list' then
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'step',step,'revision',revision,'updated',updated_at) order by updated_at desc),'[]'::jsonb)
   into answer from (select id,title,step,revision,updated_at from huayu_launch.teacher_prep_drafts where owner=me order by updated_at desc limit 50) a;
  return jsonb_build_object('items',answer);
 elsif p_action='read' then
  select * into saved from huayu_launch.teacher_prep_drafts where id=p_id and owner=me;
  if not found then raise exception 'Draft unavailable' using errcode='P0002';end if;
  return jsonb_build_object('id',saved.id,'revision',saved.revision,'snapshot',saved.snapshot);
 elsif p_action='save' then
  if jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>16000000
    or jsonb_typeof(p_data->'unit') is distinct from 'object' or jsonb_typeof(p_data->'controls') is distinct from 'object'
    or jsonb_typeof(p_data->'step') is distinct from 'number' or coalesce(p_data->>'step','') !~ '^[1-4]$' then
   raise exception 'Invalid preparation draft' using errcode='22023';
  end if;
  page:=(p_data->>'step')::smallint;
  name:=coalesce(nullif(left(name,120),''),'未命名教材');
  if p_id is null then
   perform pg_advisory_xact_lock(hashtextextended('huayu-prep-drafts:'||me::text,0));
   if (select count(*) from huayu_launch.teacher_prep_drafts where owner=me)>=50 then
    raise exception 'Too many unfinished drafts' using errcode='22023';
   end if;
   insert into huayu_launch.teacher_prep_drafts(owner,title,step,snapshot)
    values(me,name,page,p_data) returning * into saved;
  else
   update huayu_launch.teacher_prep_drafts set title=name,step=page,snapshot=p_data,revision=revision+1,updated_at=clock_timestamp()
    where id=p_id and owner=me and revision=p_revision returning * into saved;
   if not found then raise exception 'Draft changed or unavailable' using errcode='40001';end if;
  end if;
  return jsonb_build_object('id',saved.id,'revision',saved.revision);
 elsif p_action='discard' then
  delete from huayu_launch.teacher_prep_drafts where id=p_id and owner=me and revision=p_revision returning * into saved;
  if not found then raise exception 'Draft changed or unavailable' using errcode='40001';end if;
  return jsonb_build_object('id',saved.id);
 end if;
 raise exception 'Unsupported draft action' using errcode='22023';
end
$$;
revoke all on function public.huayu_launch_prep_drafts(text,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_prep_drafts(text,uuid,integer,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
