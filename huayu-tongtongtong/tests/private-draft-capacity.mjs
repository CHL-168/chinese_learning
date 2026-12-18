import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {PGlite}=await import(process.env.PGLITE_FILE || '@electric-sql/pglite');
const db=new PGlite();
const source=process.argv[2]||new URL('../supabase/',import.meta.url).pathname;
const sql=readFileSync(process.argv[3]||new URL('../supabase/huayu_private_draft_capacity.sql',import.meta.url),'utf8');
const teacher='00000000-1000-4000-8000-000000000001',other='00000000-1000-4000-8000-000000000002',one='00000000-1000-4000-8000-000000000003',two='00000000-1000-4000-8000-000000000004';
await db.exec(`
create role anon;
create role authenticated;
create schema auth;
create schema huayu_suite;
create schema huayu_launch;
create table auth.users(id uuid primary key);
insert into auth.users values('${teacher}'),('${other}');
create table huayu_launch.units(id uuid primary key,owner uuid);
insert into huayu_launch.units values('${one}','${teacher}'),('${two}','${other}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
create function huayu_suite.is_teacher(u uuid) returns boolean language sql stable as $$select u in ('${teacher}','${other}')$$;
create function public.huayu_launch_snapshot(uuid,text,jsonb) returns jsonb language sql as $$select to_jsonb(octet_length($3::text)<=1850000)$$;
-- Construct canonical JSONB exactly N UTF-8 bytes without shipping large fixtures or copies.
create function public.make_study(n int) returns jsonb language sql as $$
with base as (select jsonb_build_array(jsonb_build_object('prompt','')) a),
 d as (select n-octet_length(a::text) len from base)
select jsonb_build_array(jsonb_build_object('prompt',repeat('華',len/3)||repeat('a',len%3))) from d
$$;
create function public.make_exam(n int,p text) returns jsonb language sql as $$
with base as (select jsonb_build_object('band','A','paper',p,'items',jsonb_build_array(jsonb_build_object('type','reading','pad',''))) a),
 d as (select n-octet_length(a::text) len from base)
select jsonb_build_object('band','A','paper',p,'items',jsonb_build_array(jsonb_build_object('type','reading','pad',repeat('華',len/3)||repeat('a',len%3)))) from d
$$;
`);
for(const file of ['huayu_study_author_draft.sql','huayu_exam_author_draft.sql','huayu_exam_paper_drafts.sql','huayu_prep_drafts.sql'])await db.exec(readFileSync(source+'/'+file,'utf8'));
const get=async(sql,args=[]) => (await db.query(sql,args)).rows[0]?.j;
const who=(id,role='authenticated')=>db.exec(`reset role;set test.uid='${id}';set role ${role}`);
const admin=()=>db.exec('reset role');
const study=(bytes,scope=one)=>get("select public.huayu_launch_study_draft('save',$1::uuid,public.make_study($2)) j",[scope,bytes]);
const studySize=(scope=one)=>get("select octet_length((public.huayu_launch_study_draft('load',$1::uuid)->'items')::text) j",[scope]);
const exam=(bytes,rev,scope=one,paper='lesson')=>get("select public.huayu_launch_exam_draft('save',$1::uuid,$2,public.make_exam($3,$4)) j",[scope,rev,bytes,paper]);
const paper=(kind,bytes,rev,scope=one)=>get("select public.huayu_launch_exam_paper_draft('save',$1::uuid,$2,$3,public.make_exam($4,$2)) j",[scope,kind,rev,bytes]);
const sizePaper=kind=>get("select octet_length((public.huayu_launch_exam_paper_draft('load',$1::uuid,$2)->'data')::text) j",[one,kind]);
const sizeExam=()=>get("select octet_length((public.huayu_launch_exam_draft('load',$1::uuid)->'data')::text) j",[one]);
const sig=(name)=>get("select md5(pg_get_functiondef($1::regprocedure)) j",[name]);
const prepBefore=await sig('public.huayu_launch_prep_drafts(text,uuid,integer,jsonb)');
const approvalBefore=await sig('public.huayu_launch_snapshot(uuid,text,jsonb)');
await who(teacher);
assert.equal((await study(1850000)).ok,true);
assert.equal((await study(1850001)).ok,false);
assert.equal((await exam(2050000,0)).rev,1);
await assert.rejects(()=>exam(2050001,1),e=>e.code==='22023');
assert.equal((await paper('half',2050000,0)).rev,1);
assert.equal((await get("select public.huayu_launch_exam_paper_draft('load',$1::uuid,'lesson')->>'legacy' j",[one])),'true');
await admin();await db.exec(sql);await db.exec(sql);
assert.equal(await sig('public.huayu_launch_prep_drafts(text,uuid,integer,jsonb)'),prepBefore);
assert.equal(await sig('public.huayu_launch_snapshot(uuid,text,jsonb)'),approvalBefore);
await who(teacher);
assert.equal(await studySize(),1850000);
assert.equal(await sizeExam(),2050000);
assert.equal(await sizePaper('half'),2050000);
assert.equal((await study(19999999)).ok,true);
assert.equal((await study(20000000)).ok,true);
assert.equal((await study(20000001)).ok,false);
assert.equal(await studySize(),20000000);
assert.equal((await exam(20000000,1)).rev,2);
await assert.rejects(()=>exam(20000001,2),e=>e.code==='22023');
await assert.rejects(()=>exam(19999999,1),e=>e.code==='40001');
assert.equal(await sizeExam(),20000000);
assert.equal((await paper('half',20000000,1)).rev,2);
await assert.rejects(()=>paper('half',20000001,2),e=>e.code==='22023');
await assert.rejects(()=>paper('half',19999999,1),e=>e.code==='40001');
assert.equal(await sizePaper('half'),20000000);
assert.equal((await paper('full',19999999,0)).rev,1);
assert.equal(await sizePaper('full'),19999999);
assert.equal(await sizePaper('half'),20000000);
assert.equal((await get("select public.huayu_launch_exam_paper_draft('load',$1::uuid,'lesson')->>'legacy' j",[one])),'true');
await assert.rejects(()=>get("select public.huayu_launch_exam_paper_draft('save',$1::uuid,'half',2,jsonb_build_object('band','A','paper','half','items',(select jsonb_agg(jsonb_build_object('type','reading')) from generate_series(1,21)))) j",[one]),e=>e.code==='22023');
await who(other);
assert.equal((await study(162,one)).ok,false);
await assert.rejects(()=>exam(162,0,one),e=>e.code==='42501');
await assert.rejects(()=>paper('half',162,0,one),e=>e.code==='42501');
await admin();
// Guard must abort all updates on a drifted definition in a throwaway transaction.
const snapshot=await sig('public.huayu_launch_study_draft(text,uuid,jsonb)');
const def=await get("select pg_get_functiondef('public.huayu_launch_exam_paper_draft(text,uuid,text,integer,jsonb)'::regprocedure) j");
await db.exec(def.replace('octet_length(p_data::text)>20000000','octet_length(p_data::text)>1234'));
await assert.rejects(()=>db.exec(sql),/unexpected guard/);
await db.exec('rollback');
assert.equal(await sig('public.huayu_launch_study_draft(text,uuid,jsonb)'),snapshot);
console.log('PASS teacher-private draft caps: 20,000,000 canonical UTF-8 bytes; 20,000,001 rejects, prior save retained; approved snapshot/prep untouched; ownership, unique scopes, existing records, fallback, question count, and optimistic revisions unchanged; migration idempotent and fails closed on unexpected SQL');
