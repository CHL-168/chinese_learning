const {PGlite}=require('@electric-sql/pglite'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
(async()=>{
const d=new PGlite(), o='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',s='33333333-3333-4333-8333-333333333333',c1='11111111-1111-4111-8111-111111111112',c2='11111111-1111-4111-8111-111111111113',c3='22222222-2222-4222-8222-222222222223';
const m='select public.huayu_launch_material_library($1::text,$2::uuid,$3::jsonb) as v',c='select public.huayu_launch_course_assignments($1::text,$2::uuid,$3::uuid,$4::uuid) as v';
const sql=async(s,p)=>(await d.query(s,p)).rows[0].v;
const mat=(a,id=null,p=null)=>sql(m,[a,id,p]), course=(a,id=null,m=null,k=null)=>sql(c,[a,id,m,k]);
try{
await d.exec(`create role anon nologin; create role authenticated nologin; create schema auth; create schema huayu_launch; create schema huayu_suite;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
create function huayu_suite.is_teacher(uid uuid) returns boolean language sql as $$select uid in ('${o}'::uuid,'${b}'::uuid)$$;
create table huayu_launch.history_classes(id uuid primary key,owner uuid not null references auth.users(id));
insert into auth.users(id) values ('${o}'),('${b}'),('${s}');
insert into huayu_launch.history_classes (id,owner) values ('${c1}','${o}'),('${c2}','${o}'),('${c3}','${b}');`);
for(const f of ['huayu_teacher_material_library.sql','huayu_teacher_course_assignments.sql'])
 await d.exec(fs.readFileSync(path.join(__dirname,'../supabase',f),'utf8'));
await d.exec(`set role authenticated; set test.uid='${o}'`);
const x=await mat('save',null,{title:'寒假計畫',source:'我寒假想去臺中。'});
const y=await mat('save',null,{title:'週末計畫',source:'週末我想去公園。'});
assert.equal((await mat('read',x.id)).source,'我寒假想去臺中。');
const a1=await course('save',null,x.id,c1), a2=await course('save',null,x.id,c2), a3=await course('save',null,y.id,c1);
assert.equal((await course('list')).items.length,3);
assert.deepEqual(await course('save',null,x.id,c1),a1);
await assert.rejects(course('save',null,x.id,c3),/Class or material unavailable/);
await d.exec(`set test.uid='${b}'`);
assert.deepEqual((await course('list')).items,[]);
await assert.rejects(course('archive',a1.id),/unavailable/);
await assert.rejects(course('save',null,x.id,c3),/unavailable/);
await assert.rejects(mat('read',x.id),/unavailable/);
await assert.rejects(mat('archive',x.id),/unavailable/);
await d.exec(`set test.uid='${s}'`);
await assert.rejects(mat('list'),/Teacher authorization required/);
await assert.rejects(course('list'),/Teacher authorization required/);
await d.exec(`set test.uid='${o}'`);
await mat('archive',x.id);
assert.equal((await mat('list')).items.length,1);
assert.equal((await course('list')).items.filter(row=>row.archivedMaterial).length,2);
await course('archive',a1.id);
assert.deepEqual(new Set((await course('list')).items.map(row=>row.id)),new Set([a2.id,a3.id]));
await assert.rejects(d.query('select * from huayu_launch.teacher_material_library'),/permission denied/);
await d.exec('reset role; set role anon;');
await assert.rejects(mat('list'),/permission denied/);
console.log('PASS isolated PostgreSQL: migrations compile; many-to-many, idempotence, archive, cross-teacher and learner restrictions.');
}finally{await d.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
