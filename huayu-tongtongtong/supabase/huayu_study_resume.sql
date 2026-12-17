begin;
-- Private learner draft. Existing work, delivered responses, scoring and audio are untouched.
create table if not exists huayu_launch.study_resume_drafts (
  work_id uuid primary key references huayu_launch.work(id) on delete cascade,
  cursor integer not null check (cursor between 0 and 49),
  rev integer not null check (rev > 0),
  answers jsonb not null,
  updated_at timestamptz not null default now()
);
alter table huayu_launch.study_resume_drafts enable row level security;
revoke all on huayu_launch.study_resume_drafts from public,anon,authenticated;
create or replace function public.huayu_launch_study_resume(
 p_action text, p_token text, p_work uuid, p_cursor integer default null,
 p_rev integer default null, p_answers jsonb default null
) returns jsonb language plpgsql security definer set search_path=''
as $fn$
declare
 me uuid := auth.uid();
 li huayu_launch.links;
 w huayu_launch.work;
 d huayu_launch.study_resume_drafts;
 bank jsonb;
 n integer;
 idx integer;
 k text;
 v jsonb;
 field text;
 val jsonb;
begin
 if me is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_action is null or p_action not in ('read','save') then raise exception 'Invalid study action' using errcode='22023'; end if;
 li := huayu_launch.entry(p_token,me);
 if li.id is null or li.kind is distinct from 'study' then raise exception 'Study not available' using errcode='42501'; end if;
 -- Existing attempt submit changes this row; lock it so completed drafts cannot be written.
 select z.* into w from huayu_launch.work z where z.id=p_work and z.link=li.id and z.student=me for update;
 if w.id is null then raise exception 'Study attempt not available' using errcode='42501'; end if;
 li := huayu_launch.entry(p_token,me);
 if li.id is distinct from w.link or li.kind is distinct from 'study' then raise exception 'Study not available' using errcode='42501'; end if;
 select data->'study' into bank from huayu_launch.units where id=li.unit and owner=li.owner;
 if jsonb_typeof(bank) is distinct from 'array' then raise exception 'Study items not available' using errcode='22023'; end if;
 n:=jsonb_array_length(bank);
 if n not between 1 and 50 then raise exception 'Study items not available' using errcode='22023'; end if;
 select z.* into d from huayu_launch.study_resume_drafts z where z.work_id=w.id;
 if p_action='save' then
  if w.done then raise exception 'Study already completed' using errcode='PT409'; end if;
  if p_rev is distinct from coalesce(d.rev,0) then raise exception 'Study draft changed in another session' using errcode='PT409'; end if;
  if p_cursor is null or p_cursor not between 0 and n-1 or jsonb_typeof(p_answers) is distinct from 'object'
     or octet_length(p_answers::text)>280000 then raise exception 'Invalid study draft' using errcode='22023'; end if;
  for k,v in select key,value from jsonb_each(p_answers) loop
   if k !~ '^(0|[1-9][0-9]?)$' or jsonb_typeof(v) is distinct from 'object' then raise exception 'Invalid study item' using errcode='22023'; end if;
   idx:=k::integer;
   if idx>=n then raise exception 'Unknown study item' using errcode='22023'; end if;
   for field,val in select key,value from jsonb_each(v) loop
    if field='text' then
     if jsonb_typeof(val) is distinct from 'string' or length(val #>> '{}')>1800 then raise exception 'Invalid study text' using errcode='22023'; end if;
    elsif field='choice' then
     if jsonb_typeof(val) is distinct from 'number' or val::text !~ '^[0-4]$' then raise exception 'Invalid study choice' using errcode='22023'; end if;
     if (val::text)::integer >= (select count(*) from jsonb_array_elements(
       case when jsonb_typeof(bank->idx->'options')='array' then bank->idx->'options' else '[]'::jsonb end)
       with ordinality t(x,nr) where nr<=5 and jsonb_typeof(x)='string' and btrim(x #>> '{}')<>'') then
      raise exception 'Invalid study choice' using errcode='22023';
     end if;
    elsif field='seen' then
     if val is distinct from 'true'::jsonb then raise exception 'Invalid study position' using errcode='22023'; end if;
    elsif field='mode' then
     if jsonb_typeof(val) is distinct from 'string' or val #>> '{}' not in ('text','voice') then raise exception 'Invalid study answer mode' using errcode='22023'; end if;
    else
     raise exception 'Invalid study draft field' using errcode='22023';
    end if;
   end loop;
  end loop;
  insert into huayu_launch.study_resume_drafts as s(work_id,cursor,rev,answers)
   values(w.id,p_cursor,coalesce(d.rev,0)+1,p_answers)
   on conflict(work_id) do update set cursor=excluded.cursor,rev=excluded.rev,answers=excluded.answers,updated_at=now()
   returning s.* into d;
 end if;
 return jsonb_build_object('ok',true,'work_id',w.id,'cursor',coalesce(d.cursor,greatest(0,least(n-1,coalesce(w.step,1)-1))),
  'rev',coalesce(d.rev,0),'answers',coalesce(d.answers,'{}'::jsonb),'done',w.done);
end
$fn$;
revoke all on function public.huayu_launch_study_resume(text,text,uuid,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function public.huayu_launch_study_resume(text,text,uuid,integer,integer,jsonb) to authenticated;
commit;
