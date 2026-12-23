import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {PGlite}=require(process.env.PGLITE||'@electric-sql/pglite');
const {group}=require('../course-home.js');
const db=new PGlite();
const id=i=>'00000000-0000-0000-0000-'+String(i).padStart(12,'0');
const [teacher,otherTeacher,alice,bob,other,disabled,ca,cb,cc,mat1,mat2,u1,u2,u3,u4,u5,u6,l1,l2,l3,l4,l5,l6,l7]=Array.from({length:24},(_,i)=>id(i+1));
const token=n=>n.toString(16).padStart(64,'0');
await db.exec(`
 create role anon;create role authenticated;
 create schema auth;create schema huayu_launch;create schema huayu_suite;create schema huayu_fixed;
 create function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''app.actor'',true),'''')::uuid';
 create function auth.jwt() returns jsonb language sql stable as 'select jsonb_build_object(''amr'',jsonb_build_array(jsonb_build_object(''method'',current_setting(''app.amr'',true))))';
 create function huayu_suite.is_teacher(me uuid) returns boolean language sql stable as 'select me in (''${teacher}''::uuid,''${otherTeacher}''::uuid)';
 create table huayu_launch.history_classes(id uuid primary key,owner uuid,label text);
 create table huayu_launch.learners(id uuid primary key,owner uuid,enabled bool);
 create table huayu_launch.seat_roster(class uuid,seat text,student uuid,primary key(class,seat),unique(class,student));
 create table huayu_fixed.identity(student uuid primary key);
 create table huayu_launch.units(id uuid primary key,owner uuid,title text,data jsonb,created timestamptz default now());
 create table huayu_launch.links(id uuid primary key,owner uuid,unit uuid,kind text,closed bool default false,expires timestamptz default now()+interval '1 day');
 create table huayu_launch.history_link_classes(link uuid primary key,class uuid);
 create table huayu_launch.class_invite_tokens(link uuid primary key,token text);
 create table huayu_fixed.alias(link uuid primary key,class uuid,token text);
 create table huayu_launch.teacher_material_library(id uuid primary key,owner uuid,title text,material jsonb,created_at timestamptz default now(),archived_at timestamptz);
 create table huayu_launch.teacher_course_assignments(id uuid default gen_random_uuid(),owner uuid,material uuid,class uuid,created_at timestamptz,archived_at timestamptz);
 create table huayu_launch.work(id uuid default gen_random_uuid(),link uuid,student uuid,attempt_no int,done bool,unique(link,student,attempt_no));
 -- Contract fixture: independently scoped existing entry(), with a denied token
 -- to verify that membership alone never opens an activity. Not deployed entry.
 create function huayu_launch.entry(p_token text,who uuid) returns huayu_launch.links language sql stable as $$
  select l.* from huayu_launch.links l join huayu_launch.history_link_classes h on l.id=h.link
  join huayu_launch.seat_roster r on r.class=h.class and r.student=who
  where l.closed is false and l.expires>now()
   and p_token<>'${token(7)}'
   and (exists(select 1 from huayu_fixed.alias a where a.link=l.id and a.class=h.class and a.token=p_token)
    or exists(select 1 from huayu_launch.class_invite_tokens a where a.link=l.id and a.token=p_token))
  limit 1
 $$;
 insert into huayu_launch.learners values
 ('${alice}','${teacher}',true),('${bob}','${teacher}',true),('${other}','${otherTeacher}',true),('${disabled}','${teacher}',false);
 insert into huayu_fixed.identity values('${alice}'),('${bob}'),('${other}'),('${disabled}');
 insert into huayu_launch.history_classes values('${ca}','${teacher}','甲班'),('${cb}','${teacher}','乙班'),('${cc}','${otherTeacher}','他師班級');
 insert into huayu_launch.seat_roster values('${ca}','1','${alice}'),('${ca}','2','${disabled}'),('${cb}','1','${bob}'),('${cc}','1','${other}');
 insert into huayu_launch.teacher_material_library(id,owner,title,material) values
 ('${mat1}','${teacher}','週末計畫','{"source":"same source"}'),('${mat2}','${teacher}','認識臺灣','{}');
 insert into huayu_launch.teacher_course_assignments(owner,material,class,created_at) values
 ('${teacher}','${mat1}','${ca}','2026-10-01'),('${teacher}','${mat2}','${ca}','2026-10-02'),('${teacher}','${mat1}','${cb}','2026-10-01');
 insert into huayu_launch.units(id,owner,title,data) values
 ('${u1}','${teacher}','週末計畫 study','{"materialLibraryId":"${mat1}","study":[{"secret":"DRAFT_SECRET"}]}'),
 ('${u2}','${teacher}','週末計畫 exam','{"source":"same source","exam":[{"answer":"ANSWER_SECRET"}]}'),
 ('${u3}','${teacher}','認識臺灣 study','{"materialLibraryId":"${mat2}","study":[{}]}'),
 ('${u4}','${teacher}','只保存未發放','{"study":[{}]}'),
 ('${u5}','${otherTeacher}','另一教師課程','{"study":[{}]}'),
 ('${u6}','${teacher}','未就緒','{"study":[]}');
 insert into huayu_launch.links(id,owner,unit,kind,closed) values
 ('${l1}','${teacher}','${u1}','study',false),('${l2}','${teacher}','${u2}','exam',false),('${l3}','${teacher}','${u3}','study',false),
 ('${l4}','${teacher}','${u1}','study',false),('${l5}','${otherTeacher}','${u5}','study',false),('${l6}','${teacher}','${u6}','study',false),
 ('${l7}','${teacher}','${u3}','study',false);
 insert into huayu_launch.history_link_classes values('${l1}','${ca}'),('${l2}','${ca}'),('${l3}','${ca}'),('${l4}','${cb}'),('${l5}','${cc}'),('${l6}','${ca}'),('${l7}','${ca}');
 insert into huayu_launch.class_invite_tokens values('${l1}','${token(1)}'),('${l4}','${token(4)}'),('${l6}','${token(6)}'),('${l7}','${token(7)}');
 insert into huayu_fixed.alias values('${l2}','${ca}','${token(2)}'),('${l3}','${ca}','${token(3)}'),('${l5}','${cc}','${token(5)}');
 insert into huayu_launch.work(link,student,attempt_no,done) values
 ('${l1}','${alice}',1,true),('${l1}','${alice}',2,false),('${l1}','${bob}',1,true);
`);
const migration=readFileSync(new URL('../supabase/huayu_learner_course_home.sql',import.meta.url),'utf8');
await db.exec(migration.replace(/commit;\s*$/i,'rollback;'));
assert.equal((await db.query("select to_regprocedure('public.huayu_launch_course_home()') is null gone")).rows[0].gone,true);
await db.exec(migration);await db.exec(migration);
const actor=async (who,amr='password')=>db.query("select set_config('app.actor',$1,false),set_config('app.amr',$2,false)",[who,amr]);
const home=async()=>(await db.query('select public.huayu_launch_course_home() result')).rows[0].result;
const open=async(l)=>(await db.query('select public.huayu_launch_course_open($1) result',[l])).rows[0].result;
const grants=(await db.query("select has_function_privilege('anon','public.huayu_launch_course_home()','execute') anon_home,has_function_privilege('authenticated','public.huayu_launch_course_home()','execute') auth_home,has_function_privilege('authenticated','huayu_launch.course_home_entry(uuid)','execute') helper")).rows[0];
assert.deepEqual(grants,{anon_home:false,auth_home:true,helper:false});
const bind=async(u,m)=>(await db.query('select public.huayu_launch_course_register_material($1,$2) result',[u,m])).rows[0].result;
await actor(otherTeacher);await assert.rejects(bind(u2,mat1),/not matched/);
await actor(teacher);await assert.rejects(bind(u2,mat2),/not matched/);
assert.deepEqual(await bind(u2,mat1),{unit:u2,material:mat1});
assert.deepEqual(await bind(u2,mat1),{unit:u2,material:mat1});
assert.equal((await db.query("select data->>'materialLibraryId' as result from huayu_launch.units where id=$1",[u2])).rows[0].result,null);
await actor(alice);await assert.rejects(bind(u2,mat1),/Teacher authorization/);
const first=await home();assert.deepEqual(first.items.map(x=>x.link).sort(),[l1,l2,l3].sort());
assert.equal(first.items.find(x=>x.link===l1).attempts,2);assert.equal(first.items.find(x=>x.link===l1).latestAttempt,2);assert.equal(first.items.find(x=>x.link===l1).completedAttempts,1);
assert.equal(first.items.find(x=>x.link===l1).progress,'ongoing');
assert(!/SECRET|token/.test(JSON.stringify(first)));
assert.deepEqual(group(first.items).map(c=>c.units.map(u=>[u.title,u.activities.length])),[[['週末計畫',2],['認識臺灣',1]]]);
assert.equal((await open(l2)).token,token(2));await assert.rejects(open(l4),/not available/);await assert.rejects(open(l5),/not available/);await assert.rejects(open(l6),/not available/);await assert.rejects(open(l7),/not available/);
await actor(bob);assert.deepEqual((await home()).items.map(x=>x.link),[l4]);await assert.rejects(open(l1),/not available/);
await actor(other);assert.deepEqual((await home()).items.map(x=>x.link),[l5]);await assert.rejects(open(l1),/not available/);
await actor(teacher);await assert.rejects(home(),/Fixed student/);
await actor(disabled);await assert.rejects(home(),/Fixed student/);
await actor(alice,'anonymous');await assert.rejects(home(),/Fixed student/);
await actor('');await assert.rejects(home(),/Fixed student/);
await actor(alice);assert.deepEqual(await home(),first); // same fixed identity, same attempts
await db.query('update huayu_launch.links set closed=true where id=$1',[l1]);
assert(!((await home()).items.some(x=>x.link===l1)));await assert.rejects(open(l1),/not available/);
assert.equal((await db.query('select count(*)::int n from huayu_launch.work')).rows[0].n,3);
console.log('PASS: fixed password, class/teacher isolation, draft and unready exclusion, distinct attempts, same login, closure, no token list');
await db.close();
