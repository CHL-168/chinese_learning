-- A durable progress ledger and one active queue per teacher/course.
-- This ledger does not run Azure work itself; the teacher workspace drives a queue.
begin;
create table if not exists huayu_launch.study_audio_batches(
 owner uuid not null references auth.users(id) on delete cascade,
 scope text not null check(scope ~ '^[a-f0-9]{64}$'),
 run uuid not null,
 state text not null check(state in('running','paused','done')),
 n_total integer not null check(n_total between 1 and 250),
 n_done integer not null check(n_done between 0 and n_total),
 detail text not null default '' check(length(detail)<=120),
 updated_at timestamptz not null default now(),
 primary key (owner,scope)
);
alter table huayu_launch.study_audio_batches enable row level security;
revoke all on huayu_launch.study_audio_batches from public,anon,authenticated;

create or replace function public.huayu_launch_study_audio_batch(
 p_action text,p_scope text,p_run uuid default null,p_total integer default null,p_done integer default null,p_detail text default null
)
returns jsonb language plpgsql security definer set search_path='' as $batch$
declare me uuid:=auth.uid(); b huayu_launch.study_audio_batches;
begin
 if me is null or not coalesce(huayu_suite.is_teacher(me),false) then
   raise exception 'Teacher required' using errcode='42501';
 end if;
 if coalesce(p_scope,'') !~ '^[a-f0-9]{64}$' or coalesce(p_action,'') not in ('inspect','start','tick','pause','done') then
   raise exception 'Malformed study audio queue request' using errcode='22023';
 end if;
 if p_action<>'inspect' then
   if p_run is null or p_total is null or not p_total between 1 and 250 or
      p_done is null or not p_done between 0 and p_total or length(coalesce(p_detail,''))>120
     then raise exception 'Malformed study audio progress' using errcode='22023';end if;
   perform pg_advisory_xact_lock(hashtext(me::text),761052);
 end if;
 select * into b from huayu_launch.study_audio_batches t where t.owner=me and t.scope=p_scope;
 if p_action='start' then
   if b.state='running' and b.run<>p_run and b.updated_at>now()-interval '70 seconds' then
    return jsonb_build_object('ok',false,'active',true,'total',b.n_total,'done',b.n_done,'detail',b.detail);
   end if;
   insert into huayu_launch.study_audio_batches(owner,scope,run,state,n_total,n_done,detail)
     values(me,p_scope,p_run,'running',p_total,p_done,coalesce(p_detail,''))
     on conflict(owner,scope) do update set run=excluded.run,state='running',n_total=excluded.n_total,n_done=excluded.n_done,detail=excluded.detail,updated_at=now();
 elsif p_action in ('tick','pause','done') then
   if b.run is distinct from p_run or b.n_total is distinct from p_total or b.state<>'running' or p_done<b.n_done then
    return jsonb_build_object('ok',false,'active',false);
   end if;
   update huayu_launch.study_audio_batches
   set state=case p_action when 'pause' then 'paused' when 'done' then 'done' else 'running' end,
       n_done=p_done,detail=coalesce(p_detail,''),updated_at=now()
   where owner=me and scope=p_scope and run=p_run;
 end if;
 select * into b from huayu_launch.study_audio_batches t where t.owner=me and t.scope=p_scope;
 return case when b.owner is null then jsonb_build_object('ok',true,'found',false)
 else jsonb_build_object('ok',true,'found',true,'total',b.n_total,'done',b.n_done,'detail',b.detail,'state',b.state,
  'active',b.state='running' and b.updated_at>now()-interval '70 seconds') end;
end $batch$;
revoke all on function public.huayu_launch_study_audio_batch(text,text,uuid,integer,integer,text) from public,anon,authenticated;
grant execute on function public.huayu_launch_study_audio_batch(text,text,uuid,integer,integer,text) to authenticated;
commit;
notify pgrst,'reload schema';
