-- Apply after independent_activity_snapshot, then deploy seat-access and HTML.
-- No changes to class/password links, assessments, or existing active sessions
-- until their individual study QR is replaced.
begin;
alter table huayu_launch.seat_passes
 add column if not exists session_bound boolean not null default false,
 add column if not exists active_session uuid,
 add column if not exists active_until timestamptz;

create or replace function huayu_launch.forget_reissued_study_pass()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.proof is distinct from old.proof and exists(
  select from huayu_launch.links where id=new.link and kind='study'
 ) then
  new.redeemed:=null;
  new.session_bound:=true;
  new.active_session:=null;
  new.active_until:=null;
 end if;
 return new;
end $$;
revoke all on function huayu_launch.forget_reissued_study_pass() from public,anon,authenticated;
drop trigger if exists invalidate_replaced_study on huayu_launch.seat_passes;
create trigger invalidate_replaced_study before update of proof on huayu_launch.seat_passes
for each row execute function huayu_launch.forget_reissued_study_pass();

create or replace function public.huayu_launch_seat_bind(p_claim uuid,p_session uuid,p_keep boolean)
returns jsonb language sql security definer set search_path='' as $$
 update huayu_launch.seat_passes p set redeemed=now(),
  session_bound=l.kind='study',
  active_session=case when l.kind='study' then p_session end,
  active_until=least(l.expires,now()+case when l.kind='study' and p_keep then interval '7 days' else interval '8 hours' end)
 from huayu_launch.links l
 where p.link=l.id and p.claim=p_claim and p.claimed_at>now()-interval '90 seconds'
  and not l.closed and l.expires>now() and p.expires>now()
  and exists(select from auth.sessions s where s.id=p_session and s.user_id=p.student)
 returning jsonb_build_object('kind',l.kind,'until_at',p.active_until)
$$;
revoke all on function public.huayu_launch_seat_bind(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.huayu_launch_seat_bind(uuid,uuid,boolean) to service_role;

-- Preserve existing roster, snapshot, class and ownership checks; fail closed
-- if this installation doesn't have the expected entry predicate.
do $guard$
declare body text:=pg_get_functiondef('huayu_launch.entry(text,uuid)'::regprocedure);
begin
 if position('p.session_bound' in body)>0 then return; end if;
 if position('p.redeemed is not null)' in body)=0 or position('huayu_launch.lesson_snapshots' in body)=0
 then raise exception 'Apply independent snapshot before study resume'; end if;
 execute replace(body,'p.redeemed is not null)', $predicate$p.redeemed is not null
       and (not p.session_bound or (
         p.active_until>now() and me=auth.uid()
         and p.active_session::text=(auth.jwt()->>'session_id')
         and exists(select from auth.sessions s where s.id=p.active_session and s.user_id=me)
       )))$predicate$);
end $guard$;
commit;
notify pgrst,'reload schema';
