begin;
-- One private draft per owner-owned approved unit/version. Never read by learner RPCs.
create table if not exists huayu_launch.exam_author_drafts(
 unit uuid primary key references huayu_launch.units(id) on delete cascade,
 owner uuid not null,
 revision integer not null check(revision>0),
 data jsonb not null,
 updated timestamptz not null default now()
);
alter table huayu_launch.exam_author_drafts enable row level security;
revoke all on table huayu_launch.exam_author_drafts from public, anon, authenticated;
create or replace function public.huayu_launch_exam_draft(p_action text,p_unit uuid,p_rev integer default null,p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); d huayu_launch.exam_author_drafts%rowtype;
begin
 if me is null or p_unit is null or not exists(select 1 from huayu_launch.units u where u.id=p_unit and u.owner=me)
 then raise exception '只能讀寫自己課程的評量草稿' using errcode='42501'; end if;
 if p_action='load' then
  select * into d from huayu_launch.exam_author_drafts where unit=p_unit and owner=me;
  if not found then return '{}'::jsonb; end if;
  return jsonb_build_object('rev',d.revision,'data',d.data);
 end if;
 if p_action is distinct from 'save' then raise exception '草稿操作不適用' using errcode='22023'; end if;
 if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>2050000
 or not coalesce(p_data->>'band' in ('A','B'),false)
 or not coalesce(p_data->>'paper' in ('lesson','half','full'),false)
 or jsonb_typeof(p_data->'items') is distinct from 'array'
 then raise exception '草稿格式不符或超出容量' using errcode='22023'; end if;
 if jsonb_array_length(p_data->'items') > (case when p_data->>'paper'='lesson' then 12 else 120 end)
 or exists(select 1 from jsonb_array_elements(p_data->'items') v where jsonb_typeof(v) is distinct from 'object' or not coalesce(v->>'type' in ('reading','listening','speaking'),false))
 then raise exception '草稿題目格式或容量不符' using errcode='22023'; end if;
 if p_rev=0 then
  insert into huayu_launch.exam_author_drafts(unit,owner,revision,data) values(p_unit,me,1,p_data)
  on conflict(unit) do nothing returning * into d;
 else
  update huayu_launch.exam_author_drafts set revision=revision+1,data=p_data,updated=now()
  where unit=p_unit and owner=me and revision=p_rev returning * into d;
 end if;
 if not found then raise exception '草稿已在其他視窗更新。請先讀回，不會覆寫原草稿。' using errcode='40001'; end if;
 return jsonb_build_object('rev',d.revision);
end $$;
revoke all on function public.huayu_launch_exam_draft(text,uuid,integer,jsonb) from public, anon, authenticated;
grant execute on function public.huayu_launch_exam_draft(text,uuid,integer,jsonb) to authenticated;
commit;
