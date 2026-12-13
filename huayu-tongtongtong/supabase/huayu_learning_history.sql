begin;

create table if not exists huayu_launch.history_classes (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references auth.users(id) on delete cascade,
 label text not null check (length(label) between 1 and 80),
 created timestamptz not null default now(),
 unique (owner,label)
);
create table if not exists huayu_launch.history_link_classes (
 link uuid primary key references huayu_launch.links(id) on delete cascade,
 class uuid not null references huayu_launch.history_classes(id) on delete cascade
);
alter table huayu_launch.history_classes enable row level security;
alter table huayu_launch.history_link_classes enable row level security;
revoke all on huayu_launch.history_classes,huayu_launch.history_link_classes from public,anon,authenticated;

create or replace function public.huayu_launch_history(
 p_action text default 'list', p_label text default null, p_link uuid default null, p_class uuid default null
)
returns jsonb
language plpgsql security definer
set search_path = pg_catalog,public
as $fn$
declare
 me uuid := auth.uid();
 result_id uuid;
 label_text text := btrim(coalesce(p_label,''));
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
   raise exception 'Teacher access required' using errcode='42501';
 end if;
 if p_action = 'create' then
   if length(label_text) not between 1 and 80 then raise exception 'Class label must contain 1 to 80 characters'; end if;
   insert into huayu_launch.history_classes(owner,label) values(me,label_text)
   on conflict(owner,label) do nothing returning id into result_id;
   if result_id is null then select c.id into result_id from huayu_launch.history_classes c where c.owner=me and c.label=label_text; end if;
   return jsonb_build_object('id',result_id);
 elsif p_action = 'bind' then
   if not exists(select 1 from huayu_launch.links l where l.id=p_link and l.owner=me)
      or not exists(select 1 from huayu_launch.history_classes c where c.id=p_class and c.owner=me) then
     raise exception 'Class or activity not available' using errcode='42501';
   end if;
   insert into huayu_launch.history_link_classes(link,class) values(p_link,p_class) on conflict(link) do nothing;
   if not exists(select 1 from huayu_launch.history_link_classes x where x.link=p_link and x.class=p_class) then
     raise exception 'Activity already assigned to a class' using errcode='23505';
   end if;
   return jsonb_build_object('ok',true);
 elsif p_action <> 'list' or p_action is null then
   raise exception 'Unsupported history action';
 end if;
 return jsonb_build_object(
   'classes',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'label',c.label) order by c.created desc),'[]'::jsonb)
      from huayu_launch.history_classes c where c.owner=me),
   'assignments',(select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'class_id',c.id,'unit_id',l.unit)),'[]'::jsonb)
      from huayu_launch.links l left join huayu_launch.history_link_classes a on a.link=l.id
      left join huayu_launch.history_classes c on c.id=a.class and c.owner=me where l.owner=me),
   'work',(select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.id),'[]'::jsonb) from (
      select w.id,l.id link_id,u.id unit_id,c.id class_id,s.id learner_id,s.label,u.title,l.kind,
             w.done,w.score,w.total,w.updated updated_at,
             (w.done and w.voice is not null and w.voice <> 'null'::jsonb and w.voice <> '{}'::jsonb) has_voice,
             (nullif(btrim(w.feedback),'') is not null) has_feedback
      from huayu_launch.work w join huayu_launch.links l on l.id=w.link and l.owner=me
      join huayu_launch.units u on u.id=l.unit and u.owner=me join huayu_launch.learners s on s.id=w.student and s.owner=me
      left join huayu_launch.history_link_classes a on a.link=l.id
      left join huayu_launch.history_classes c on c.id=a.class and c.owner=me
      order by w.updated desc,w.id limit 201) x)
 );
end
$fn$;
revoke all on function public.huayu_launch_history(text,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.huayu_launch_history(text,text,uuid,uuid) to authenticated;

commit;
