begin;
create table if not exists huayu_launch.exam_paper_drafts(
 unit uuid not null references huayu_launch.units(id) on delete cascade,
 paper text not null check(paper in ('lesson','half','full')),
 owner uuid not null,
 revision integer not null check(revision>0),
 data jsonb not null,
 updated timestamptz not null default now(),
 primary key(unit,paper)
);
alter table huayu_launch.exam_paper_drafts enable row level security;
revoke all on huayu_launch.exam_paper_drafts from public,anon,authenticated;
create or replace function public.huayu_launch_exam_paper_draft(p_action text,p_unit uuid,p_paper text,p_rev integer default null,p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); d huayu_launch.exam_paper_drafts%rowtype; old jsonb;
begin
 if me is null or p_unit is null or not exists(select 1 from huayu_launch.units where id=p_unit and owner=me) then
  raise exception '只能讀寫自己課程的評量草稿' using errcode='42501';
 end if;
 if not coalesce(p_paper in ('lesson','half','full'),false) then raise exception '卷型不適用' using errcode='22023'; end if;
 if p_action='load' then
  select * into d from huayu_launch.exam_paper_drafts where unit=p_unit and paper=p_paper and owner=me;
  if found then return jsonb_build_object('rev',d.revision,'data',d.data);end if;
  select l.data into old from huayu_launch.exam_author_drafts l where l.unit=p_unit and l.owner=me
   and l.data->>'paper'=p_paper and coalesce(l.data->>'form',p_paper)=p_paper;
  if found then return jsonb_build_object('rev',0,'data',old,'legacy',true);end if;
  return '{}'::jsonb;
 end if;
 if p_action is distinct from 'save' or p_rev is null or p_rev<0 then raise exception '草稿操作或版本不適用' using errcode='22023';end if;
 if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>2050000
 or p_data->>'paper' is distinct from p_paper or coalesce(p_data->>'form',p_paper) is distinct from p_paper
 or not coalesce(p_data->>'band' in ('A','B'),false)
 or jsonb_typeof(p_data->'items') is distinct from 'array' then raise exception '草稿格式不符或超出容量' using errcode='22023';end if;
 if jsonb_array_length(p_data->'items') > (case p_paper when 'lesson' then 12 when 'half' then 20 else 50 end)
 or exists(select 1 from jsonb_array_elements(p_data->'items') v where jsonb_typeof(v) is distinct from 'object' or not coalesce(v->>'type' in ('reading','listening','speaking'),false))
 then raise exception '草稿題型或題數不適用' using errcode='22023';end if;
 if p_rev=0 then
  insert into huayu_launch.exam_paper_drafts(unit,paper,owner,revision,data) values(p_unit,p_paper,me,1,p_data)
  on conflict(unit,paper) do nothing returning * into d;
 else
  update huayu_launch.exam_paper_drafts set revision=revision+1,data=p_data,updated=now()
  where unit=p_unit and paper=p_paper and owner=me and revision=p_rev returning * into d;
 end if;
 if not found then raise exception '此卷草稿已在其他視窗更新。請先讀回；原草稿沒有覆寫。' using errcode='40001';end if;
 return jsonb_build_object('rev',d.revision);
end $$;
revoke all on function public.huayu_launch_exam_paper_draft(text,uuid,text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_exam_paper_draft(text,uuid,text,integer,jsonb) to authenticated;
commit;
