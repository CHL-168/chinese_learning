-- huayu_p0_revoke_anon_secdef.sql
-- P0-3: stop anonymous (anon / PUBLIC) EXECUTE on SECURITY DEFINER helpers that the
-- browser never needs to call directly.
--
-- Source of truth for every signature below: read-only snapshot
-- secdef_anon_functions_clean.json (13 public SECURITY DEFINER functions executable by anon).
-- Every statement names the schema and full argument types, so overloads are never touched.
--
-- Idempotent: REVOKE/GRANT of an already-revoked/granted privilege is a no-op, so this file
-- can be re-run safely. Section A runs in one transaction and first checks that all 8 exact
-- signatures exist; if any is missing it aborts without changing anything.
--
-- Not applied in this round. Apply only after manual approval; nothing here connects to a database.
-- Contains no keys, tokens or passwords.

-- ===========================================================================================
-- Pre-apply read-only verification (run manually; SELECT only)
-- ===========================================================================================
-- select p.oid::regprocedure as signature,
--        p.prosecdef as security_definer,
--        p.proacl as acl,
--        has_function_privilege('anon', p.oid, 'EXECUTE') as anon_exec,
--        has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_exec,
--        exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
--                where a.grantee = 0 and a.privilege_type = 'EXECUTE') as public_exec
--   from pg_proc p
--  where p.oid in (
--    'public.assignment_class(uuid)'::regprocedure,
--    'public.handle_new_user()'::regprocedure,
--    'public.is_teacher()'::regprocedure,
--    'public.my_class_id()'::regprocedure,
--    'public.owns_class(uuid)'::regprocedure,
--    'public.owns_lesson(uuid)'::regprocedure,
--    'public.rls_auto_enable()'::regprocedure,
--    'public.student_in_my_class(uuid)'::regprocedure,
--    'public.huayu_suite_open(text)'::regprocedure,
--    'public.huayu_suite_progress(text, text, integer, boolean, jsonb)'::regprocedure,
--    'public.huayu_winter_read(text, jsonb)'::regprocedure,
--    'public.huayu_winter_track(text, text, integer, boolean, jsonb)'::regprocedure,
--    'public.huayu_launch_anonymous_poll_guest(text, text, text, integer)'::regprocedure)
--  order by 1;
-- Expected before apply (snapshot): all 13 rows anon_exec = true and auth_exec = true;
-- the 8 Section A rows have acl = NULL (default ACL, so PUBLIC can execute).

-- ===========================================================================================
-- Section A (EXECUTED): 8 trigger / event-trigger / RLS helper functions
-- ===========================================================================================
-- Trigger functions:       public.handle_new_user()  RETURNS trigger
-- Event trigger function:  public.rls_auto_enable()  RETURNS event_trigger
--   PostgreSQL checks EXECUTE on a trigger function only when the trigger is created, not
--   when it fires, so revoking it from anon/PUBLIC does not stop the existing triggers.
-- RLS helpers (used inside policies for signed-in users):
--   public.assignment_class(uuid), public.is_teacher(), public.my_class_id(),
--   public.owns_class(uuid), public.owns_lesson(uuid), public.student_in_my_class(uuid)
--   They currently reach authenticated only through PUBLIC, so authenticated is granted
--   explicitly before PUBLIC is revoked; signed-in RLS queries keep working.
--   service_role (server-side role name, not a key) is granted too, to keep its prior access.

begin;

do $guard$
declare
  sig text;
begin
  foreach sig in array array[
    'public.assignment_class(uuid)',
    'public.handle_new_user()',
    'public.is_teacher()',
    'public.my_class_id()',
    'public.owns_class(uuid)',
    'public.owns_lesson(uuid)',
    'public.rls_auto_enable()',
    'public.student_in_my_class(uuid)'
  ] loop
    if to_regprocedure(sig) is null then
      raise exception 'P0-3 aborted: expected function % not found; nothing changed', sig;
    end if;
  end loop;
end
$guard$;

-- RLS helpers: grant signed-in access explicitly first, then remove anon/PUBLIC.
grant execute on function public.assignment_class(uuid) to authenticated, service_role;
grant execute on function public.is_teacher() to authenticated, service_role;
grant execute on function public.my_class_id() to authenticated, service_role;
grant execute on function public.owns_class(uuid) to authenticated, service_role;
grant execute on function public.owns_lesson(uuid) to authenticated, service_role;
grant execute on function public.student_in_my_class(uuid) to authenticated, service_role;

revoke execute on function public.assignment_class(uuid) from anon, public;
revoke execute on function public.handle_new_user() from anon, public;
revoke execute on function public.is_teacher() from anon, public;
revoke execute on function public.my_class_id() from anon, public;
revoke execute on function public.owns_class(uuid) from anon, public;
revoke execute on function public.owns_lesson(uuid) from anon, public;
revoke execute on function public.rls_auto_enable() from anon, public;
revoke execute on function public.student_in_my_class(uuid) from anon, public;

commit;

-- ===========================================================================================
-- Section B (COMMENTED OUT, do not run yet): 4 legacy activity RPCs
-- ===========================================================================================
-- Still called by anonymous students:
--   workspace.html     -> huayu_suite_open, huayu_suite_progress   (rpc('open'), rpc('progress'))
--   winter-class.html  -> huayu_winter_read, huayu_winter_track    (rpc('read'), rpc('track'))
-- Revoking now would break those pages. Uncomment and run by hand only after 建宏 confirms the
-- old activities are retired. Snapshot ACL is explicit (anon=X, authenticated=X); PUBLIC is
-- not granted, but it is listed so the statements stay idempotent.
--
-- begin;
-- revoke execute on function public.huayu_suite_open(text) from anon, public;
-- revoke execute on function public.huayu_suite_progress(text, text, integer, boolean, jsonb) from anon, public;
-- revoke execute on function public.huayu_winter_read(text, jsonb) from anon, public;
-- revoke execute on function public.huayu_winter_track(text, text, integer, boolean, jsonb) from anon, public;
-- commit;

-- ===========================================================================================
-- Section C (KEEP, never revoke): current anonymous poll guest RPC
-- ===========================================================================================
-- public.huayu_launch_anonymous_poll_guest(text, text, text, integer)
-- launch.html:743 (main baseline; line 790 on this branch after the demo CSS was added) calls
-- req('/rest/v1/rpc/huayu_launch_anonymous_poll_guest', ...) for the #poll= guest route
-- without signing in. anon must keep EXECUTE. This file intentionally has no statement for it.

-- ===========================================================================================
-- Post-apply read-only verification (run manually; SELECT only)
-- ===========================================================================================
-- select p.oid::regprocedure as signature,
--        has_function_privilege('anon', p.oid, 'EXECUTE') as anon_exec,
--        has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_exec,
--        exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
--                where a.grantee = 0 and a.privilege_type = 'EXECUTE') as public_exec,
--        p.proacl as acl
--   from pg_proc p
--  where p.oid in (
--    'public.assignment_class(uuid)'::regprocedure,
--    'public.handle_new_user()'::regprocedure,
--    'public.is_teacher()'::regprocedure,
--    'public.my_class_id()'::regprocedure,
--    'public.owns_class(uuid)'::regprocedure,
--    'public.owns_lesson(uuid)'::regprocedure,
--    'public.rls_auto_enable()'::regprocedure,
--    'public.student_in_my_class(uuid)'::regprocedure,
--    'public.huayu_launch_anonymous_poll_guest(text, text, text, integer)'::regprocedure)
--  order by 1;
-- Expected after apply:
--   all 8 Section A rows: anon_exec = false, public_exec = false
--   6 RLS helpers:        auth_exec = true
--   handle_new_user(), rls_auto_enable(): auth_exec = false (they are fired by triggers only)
--   huayu_launch_anonymous_poll_guest:    anon_exec = true (unchanged, Section C)
-- Optional smoke check, signed in as a teacher in the app: dashboard and class lists still load.

-- ===========================================================================================
-- Rollback (COMMENTED OUT): restores the snapshot privileges for Section A
-- ===========================================================================================
-- Snapshot ACL for the 8 Section A functions was NULL (default: owner + PUBLIC). Granting PUBLIC
-- again restores anon/authenticated access through PUBLIC.
--
-- begin;
-- grant execute on function public.assignment_class(uuid) to public;
-- grant execute on function public.handle_new_user() to public;
-- grant execute on function public.is_teacher() to public;
-- grant execute on function public.my_class_id() to public;
-- grant execute on function public.owns_class(uuid) to public;
-- grant execute on function public.owns_lesson(uuid) to public;
-- grant execute on function public.rls_auto_enable() to public;
-- grant execute on function public.student_in_my_class(uuid) to public;
-- commit;
--
-- Rollback for Section B, only if it was ever uncommented and run (snapshot ACL had anon=X):
-- begin;
-- grant execute on function public.huayu_suite_open(text) to anon;
-- grant execute on function public.huayu_suite_progress(text, text, integer, boolean, jsonb) to anon;
-- grant execute on function public.huayu_winter_read(text, jsonb) to anon;
-- grant execute on function public.huayu_winter_track(text, text, integer, boolean, jsonb) to anon;
-- commit;
