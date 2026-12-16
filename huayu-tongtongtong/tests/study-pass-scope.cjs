const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const read=name=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../supabase/'+name+'.sql'),'utf8');
(async()=>{
const db=new PGlite();
try{
const entry=read('huayu_independent_activity_snapshot').match(/CREATE OR REPLACE FUNCTION huayu_launch\.entry\(p_token text, me uuid\)[\s\S]*?\$function\$;/)[0];
await db.exec(`
create schema huayu_launch;create schema huayu_suite;create schema auth;
create role anon;create role authenticated;create role service_role;
set search_path to huayu_launch,public;
create function auth.uid() returns uuid language sql as $$select md5('learner')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',md5(current_setting('test.sid'))::uuid)$$;
create function huayu_suite.is_teacher(uuid) returns boolean language sql as $$select true$$;
create table auth.sessions(id uuid, user_id uuid);
create table links(id uuid primary key,owner uuid,hash bytea,closed boolean,expires timestamptz,kind text,unit uuid);
create table history_classes(id uuid primary key,owner uuid);
create table learners(id uuid primary key,owner uuid,enabled boolean);
create table lesson_snapshots(unit uuid,owner uuid,kind text);
create table history_link_classes(link uuid,class uuid);
create table snapshot_class_binding(link uuid,class uuid);
create table class_invite_tokens(link uuid,token text);
${read('huayu_seat_access').split('create or replace function huayu_launch.entry')[0].replace('begin;','')}
${entry}
${read('huayu_study_resume_phase5')}
${read('huayu_study_resume_phase5')}
set test.sid='s1';
insert into learners values(auth.uid(),md5('t')::uuid,true);
insert into history_classes values(md5('c')::uuid,md5('t')::uuid);
insert into seat_roster values(md5('c')::uuid,'7',auth.uid());
insert into auth.sessions select md5(s)::uuid,auth.uid() from unnest(array['s1','s2']) s;
insert into links select md5(x)::uuid,md5('t')::uuid,sha256(convert_to(repeat(x,64),'UTF8')),false,now()+interval '3 days','study',md5(x)::uuid from unnest(array['a','b']) x;
insert into lesson_snapshots select unit,owner,kind from links;
insert into history_link_classes select id,md5('c')::uuid from links;
insert into seat_activities select id,md5('c')::uuid,repeat('a',64) from links;
insert into seat_passes(link,student,seat,proof,expires,claim,claimed_at)
 select id,auth.uid(),'7',sha256(convert_to(id::text,'UTF8')),now()+interval '24 hours',id,now() from links;
select public.huayu_launch_seat_bind(id,md5('s1')::uuid,true) from links;
`);
const allowed=async()=> (await db.query("select x from unnest(array['a','b']) x where (huayu_launch.entry(repeat(x,64),auth.uid())).id is not null order by x")).rows.map(r=>r.x);
assert.deepEqual(await allowed(),['a','b']);
await db.exec("update seat_passes set proof='new',claim=null where link=md5('a')::uuid");
assert.deepEqual(await allowed(),['b']);
await db.exec("update seat_passes set claim=link,claimed_at=now() where link=md5('a')::uuid; select public.huayu_launch_seat_bind(md5('a')::uuid,md5('s2')::uuid,true);");
assert.deepEqual(await allowed(),['b']);
await db.exec("set test.sid='s2'");
assert.deepEqual(await allowed(),['a']);
await db.exec("update links set closed=true where id=md5('a')::uuid");
assert.deepEqual(await allowed(),[]);
await db.exec("update links set closed=false;update seat_passes set active_until=now()-interval '1 second'");
assert.deepEqual(await allowed(),[]);
console.log('PASS actual entry + migration twice: reissue isolated, session binding, closure and expiration');
}finally{await db.close()}
})().catch(e=>{console.error(e.message,e.detail,e.where);process.exitCode=1});
