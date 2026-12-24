'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {test}=require('node:test'),{PGlite}=require(process.env.HUAYU_PGLITE_PATH||'@electric-sql/pglite');
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
test('release-bound route and actual practice history with class/owner isolation, replay and evidence checks',async()=>{
 const db=await PGlite.create();
 const t=id(1),u=id(2),s=id(3),s2=id(4),c=id(5),c2=id(6),l=id(7),l2=id(8),other=id(9),s3=id(10),c3=id(11),l3=id(12);
 const reader={vocab:[{w:'爬山',tr:'hike'},{w:'拍照',tr:'take pictures'}],grammar:['不但……而且……'],lines:[{sp:'甲',zh:'你想去哪裡？'},{sp:'乙',zh:'不但要爬山，而且要拍照。'}]};
 const doc=JSON.stringify({study:[{reader}]});
 const as=async x=>{await db.query("select set_config('test.uid',$1,false)",[x]);await db.exec('set role authenticated')};
 const reset=()=>db.exec('reset role');
 const rpc=async(action,token='a',payload=null,rev=null,release=u)=>(await db.query('select public.huayu_launch_study_learning($1,$2,$3::jsonb,$4,$5::uuid) result',[action,token,payload===null?null:JSON.stringify(payload),rev,release])).rows[0].result;
 const history=async(cl,link)=>(await db.query('select public.huayu_launch_study_learning_history($1::uuid,$2::uuid) result',[cl,link])).rows[0].result;
 const ev=(n,mode,target,line,response)=>({id:id(100+n),mode,target,line,response});
 try{
  await db.exec(`
   create role anon; create role authenticated;
   create schema auth; create schema huayu_launch; create schema huayu_suite;
   create table huayu_launch.learners(id uuid primary key,owner uuid,enabled boolean);
   create table huayu_launch.units(id uuid primary key,owner uuid,data jsonb);
   create table huayu_launch.links(id uuid primary key,owner uuid,unit uuid,kind text,token text);
   create table huayu_launch.history_classes(id uuid primary key,owner uuid);
   create table huayu_launch.history_link_classes(link uuid,class uuid);
   create table huayu_launch.seat_roster(class uuid,student uuid,seat text);
   create table huayu_launch.lesson_snapshots(unit uuid,owner uuid,kind text);
   create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
   create function huayu_suite.is_teacher(me uuid) returns boolean language sql as $$ select me in ('${t}'::uuid,'${other}'::uuid) $$;
   create function huayu_launch.entry(p_token text,me uuid) returns huayu_launch.links language sql as $$
     select z from huayu_launch.links z join huayu_launch.history_link_classes h on h.link=z.id
     join huayu_launch.seat_roster r on r.class=h.class join huayu_launch.learners g on g.id=r.student
     where z.token=p_token and r.student=me and g.enabled and g.owner=z.owner
   $$;
   insert into huayu_launch.learners values ('${s}','${t}',true),('${s2}','${t}',true),('${s3}','${other}',true);
   insert into huayu_launch.units values ('${u}','${t}','${doc}'::jsonb),('${id(99)}','${other}','${doc}'::jsonb);
   insert into huayu_launch.lesson_snapshots values ('${u}','${t}','study'),('${id(99)}','${other}','study');
   insert into huayu_launch.history_classes values ('${c}','${t}'),('${c2}','${t}'),('${c3}','${other}');
   insert into huayu_launch.links values ('${l}','${t}','${u}','study','a'),('${l2}','${t}','${u}','study','b'),('${l3}','${other}','${id(99)}','study','c');
   insert into huayu_launch.history_link_classes values ('${l}','${c}'),('${l2}','${c2}'),('${l3}','${c3}');
   insert into huayu_launch.seat_roster values ('${c}','${s}','1'),('${c2}','${s2}','1'),('${c3}','${s3}','1');
   grant usage on schema auth to authenticated;
  `);
  await db.exec(fs.readFileSync(path.join(__dirname,'..','supabase','huayu_study_learning_progress.sql'),'utf8'));
  // Rerunning additive migration is safe.
  await db.exec(fs.readFileSync(path.join(__dirname,'..','supabase','huayu_study_learning_progress.sql'),'utf8'));
  await as(s);
  assert.equal((await rpc('state')).rev,0);
  assert.deepEqual((await rpc('state')).results,[]);
  const route={sectionId:'vocabulary',blockIndex:0,showHome:false,seen:['vocabulary/0'],checked:[],completed:['vocabulary/0'],routeMinutes:5,route:[{sectionId:'vocabulary',blockIndex:0}]};
  assert.equal((await rpc('route','a',route,0)).rev,1);
  assert.deepEqual((await rpc('state')).route,route);
  await assert.rejects(rpc('route','a',{...route,anything:'private text'},1),{code:'22023'});
  await assert.rejects(rpc('route','a',route,0),{code:'PT409'});
  let routeRev=1;
  for(const sectionId of ['structure','dialogue','text','task']){
   const next={...route,sectionId,seen:[sectionId+'/0'],completed:[sectionId+'/0'],route:[{sectionId,blockIndex:0}]};
   assert.equal((await rpc('route','a',next,routeRev)).rev,++routeRev);
   assert.deepEqual((await rpc('state')).route,next);
  }
  await assert.rejects(rpc('route','a',{...route,sectionId:'unknown'},routeRev),{code:'22023'});
  await assert.rejects(rpc('state','b'),{code:'42501'});
  await assert.rejects(history(c,l),{code:'42501'});
  await assert.rejects(db.query('select * from huayu_launch.study_learning_events'),{code:'42501'});
  await rpc('event','a',ev(1,'card',0,-1,'unfamiliar'));
  await rpc('event','a',ev(2,'matching',0,-1,'1'));
  await rpc('event','a',ev(2,'matching',0,-1,'1')); // retry, exactly once
  await rpc('event','a',ev(3,'matching',0,-1,'0'));
  await rpc('event','a',ev(4,'cloze',0,1,'爬山'));
  await rpc('event','a',ev(5,'structure',0,1,'拍照'));
  const got=(await rpc('state')).results;
  const matching=got.find(r=>r.mode==='matching');assert.deepEqual([matching.attempted,matching.wrong,matching.latest],[2,1,'correct']);
  assert.deepEqual([got.find(r=>r.mode==='card').attempted,got.find(r=>r.mode==='card').wrong,got.find(r=>r.mode==='card').latest],[0,0,'unfamiliar']);
  assert.equal(got.find(r=>r.mode==='structure').wrong,1);
  assert.equal(got.find(r=>r.mode==='cloze').latest,'correct');
  await assert.rejects(rpc('event','a',ev(5,'structure',0,1,'而且')),{code:'PT409'});
  await assert.rejects(rpc('event','a',ev(6,'cloze',0,0,'爬山')),{code:'22023'});
  await reset();await as(s2);assert.deepEqual((await rpc('state','b')).results,[]);await assert.rejects(rpc('state','a'),{code:'42501'});
  await reset();await as(t);let h=await history(c,l);assert.equal(h.rows.length,4);assert.deepEqual(h.seats,['1']);assert.ok(h.rows.every(r=>r.seat==='1'));
  assert.deepEqual((await history(c2,l2)).rows,[]);
  await assert.rejects(history(c2,l),{code:'42501'});
  await assert.rejects(history(c3,l3),{code:'42501'});
  await reset();await as(other);await assert.rejects(history(c,l),{code:'42501'});
  // A re-bound link cannot attribute old event indices or bookmarks to new release.
  await reset();const replacement=id(13);
  await db.query('insert into huayu_launch.units values($1,$2,$3::jsonb)',[replacement,t,doc]);
  await db.query("insert into huayu_launch.lesson_snapshots values($1,$2,'study')",[replacement,t]);
  await db.query('update huayu_launch.links set unit=$1 where id=$2',[replacement,l]);
  await as(s);const fresh=await rpc('state');assert.equal(fresh.unit,replacement);assert.equal(fresh.rev,0);assert.deepEqual(fresh.results,[]);
  await assert.rejects(rpc('event','a',ev(8,'card',0,-1,'familiar')),{code:'PT409'});
  await rpc('event','a',ev(8,'card',0,-1,'familiar'),null,replacement);
  await reset();await as(t);const updated=await history(c,l);assert.equal(updated.rows.length,1);assert.equal(updated.rows[0].latest,'familiar');
 }finally{await db.close();}
});
