import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const PGlite=(await import(process.env.PGLITE_FILE||'@electric-sql/pglite')).PGlite;
const db=new PGlite();
const sql=f=>readFileSync(new URL('../supabase/'+f,import.meta.url),'utf8');
const id=n=>'a0000000-0000-4000-8000-'+String(n).padStart(12,'0');
const t1=id(1),t2=id(2),s1=id(3),s2=id(4);
const query=async(q,args=[])=> (await db.query(q,args)).rows;
const scalar=async(q,args=[])=> (await query(q,args))[0]?.j;
const who=async(actor,role='authenticated')=>db.exec(`reset role;set test.uid='${actor}';set role ${role}`);
const admin=()=>db.exec('reset role');
const mat=(action,mid=null,data=null)=>scalar('select public.huayu_launch_material_library($1::text,$2::uuid,$3::jsonb) j',[action,mid,data]);
const prep=(action,did=null,rev=null,data=null)=>scalar('select public.huayu_launch_prep_drafts($1::text,$2::uuid,$3::integer,$4::jsonb) j',[action,did,rev,data]);
const snapshot=(request,kind,data)=>scalar('select public.huayu_launch_snapshot($1::uuid,$2::text,$3::jsonb) j',[request,kind,data]);
const open=token=>scalar('select public.huayu_launch_open($1::text) j',[token]);
const safe={author:'王老師',date:'2026-12-26',title:'教材甲：交通',reviewer:'李老師',publisher:'測試教學中心',url:'https://publisher.example.org/lesson?id=1',citation:'教師核對的公開出處'};
const source1='這是一份關於交通與通勤的原教材內容。'.repeat(5),source2='這是一份關於週末生活與活動的原教材內容。'.repeat(5);
const shell={title:'教材甲',level:'A2',sourceChecked:true,source:source1,goals:['使用目標詞描述交通安排'],study:[{prompt:'我要怎麼去？',example:'我搭公車去。'}]};
const base=`
create role anon;create role authenticated;
create schema auth;create schema storage;create schema huayu_suite;create schema huayu_launch;
grant usage on schema storage to anon,authenticated;
create table auth.users(id uuid primary key);
insert into auth.users values('${t1}'),('${t2}'),('${s1}'),('${s2}');
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
create function huayu_suite.is_teacher(u uuid) returns boolean language sql stable as $$select u in ('${t1}','${t2}')$$;
create function storage.allow_only_operation(op text) returns boolean language sql stable as $$select coalesce(current_setting('test.storage_op',true)=op,false)$$;
create function storage.allow_any_operation(ops text[]) returns boolean language sql stable as $$select coalesce(current_setting('test.storage_op',true)=any(ops),false)$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text references storage.buckets(id),name text,metadata jsonb,primary key(bucket_id,name));
alter table storage.objects enable row level security;
grant select,insert,update,delete on storage.objects to anon,authenticated;
create policy other_buckets_broad on storage.objects for all to public using(true) with check(true);
create table huayu_launch.units(id uuid primary key default gen_random_uuid(),owner uuid,title text,data jsonb,created timestamptz default now());
create table huayu_launch.lesson_snapshots(unit uuid,owner uuid,request uuid,kind text,fingerprint bytea);
create table huayu_launch.links(id uuid primary key,unit uuid,owner uuid,kind text,hash bytea,closed boolean default false,expires timestamptz default now()+interval '1 day');
create table huayu_launch.work(id uuid primary key,link uuid references huayu_launch.links,student uuid,done boolean default false,voice jsonb default '{}');
create table huayu_launch.exam_forward_state(work_id uuid primary key references huayu_launch.work,next_index int default 0,bank_fingerprint text);
create table huayu_launch.seat_activities(link uuid,token text);
create table huayu_launch.class_invite_tokens(link uuid,token text);
create table huayu_launch.allowed_links(link uuid,student uuid,primary key(link,student));
create table huayu_launch.teacher_archived_versions(unit uuid primary key);
create function huayu_launch.entry(t text,u uuid) returns huayu_launch.links language sql stable as $$
 select l from huayu_launch.links l join huayu_launch.allowed_links x on x.link=l.id and x.student=u
 where l.hash=sha256(convert_to(t,'UTF8')) and l.expires>now() and not l.closed $$;
create function huayu_launch.audio(t text) returns boolean language sql stable as $$select t like 'data:audio/%'$$;
create function huayu_launch.study_audio_refs(v jsonb) returns jsonb language sql stable as $$select case when jsonb_typeof(v)='array' then v else '[]'::jsonb end$$;
create function huayu_launch.study_owned_audio_refs(o uuid,v jsonb) returns boolean language sql stable as $$select v=to_jsonb(array[repeat('a',64)])$$;
`;
try{
 await db.exec(base);
 for(const f of ['huayu_teacher_material_library.sql','huayu_prep_drafts.sql'])await db.exec(sql(f));
 const phase2=sql('huayu_study_audio_snapshot_phase2.sql');
 await db.exec(phase2.slice(phase2.indexOf('create or replace function huayu_launch.snapshot_reader_data'),phase2.indexOf('-- The existing learner-entry')));
 await db.exec(sql('huayu_activity_media_storage.sql'));
 const independent=sql('huayu_independent_activity_snapshot.sql');
 await db.exec(independent.slice(independent.indexOf('CREATE OR REPLACE FUNCTION public.huayu_launch_open(p_token text)'),independent.indexOf('-- Non-seat class grants')));
 await db.exec(sql('huayu_activity_media_open_readiness.sql'));
 await db.exec(sql('huayu_assessment_video_storage.sql'));
 await db.exec(sql('huayu_study_pedagogy_scenes.sql'));
 await db.exec(sql('huayu_study_unit_r6.sql'));
 await db.exec(sql('huayu_material_readiness.sql'));
 // Existing records saved before this migration must not change.
 await who(t1);const legacy=await mat('save',null,{title:'舊教材',source:'舊版不帶來源欄位',sourceMeta:[{label:'課文'}]});
 const previous=await mat('read',legacy.id);
 const oldUnit=await snapshot(id(10),'study',shell);
 await admin();const previousUnit=await scalar('select data j from huayu_launch.units where id=$1::uuid',[oldUnit.id]);
 const migration=sql('huayu_material_source_attribution_r8.sql');
 await db.exec(migration);await db.exec(migration);
 assert.deepEqual(await scalar('select data j from huayu_launch.units where id=$1::uuid',[oldUnit.id]),previousUnit,'existing approved version exact');
 await who(t1);
 assert.deepEqual(await mat('read',legacy.id),previous,'existing teacher library data exact');
 const a=await mat('save',null,{title:'教材甲',source:source1,sourceAttribution:{...safe,secret:'private teacher note'},sourceMeta:[{label:'課文'}]});
 const b=await mat('save',null,{title:'教材乙',source:source2});
 assert.deepEqual((await mat('read',a.id)).sourceAttribution,safe);assert(!('sourceAttribution' in await mat('read',b.id)));
 const list=(await mat('list')).items;
 assert.deepEqual(list.find(r=>r.id===a.id).sourceAttribution,safe);
 assert.equal(list.find(r=>r.id===b.id).sourceAttribution,null);
 // Old clients which omit the field do not clear a valid, teacher-owned attribution.
 await mat('save',a.id,{title:'教材甲',source:source1});
 assert.deepEqual((await mat('read',a.id)).sourceAttribution,safe);
 // Do not infer that entirely new text has the old source when an older client omits attribution.
 await mat('save',a.id,{title:'教材甲',source:source2});
 assert(!('sourceAttribution' in await mat('read',a.id)));
 await mat('save',a.id,{title:'教材甲',source:source1,sourceAttribution:safe});
 const makeDraft=(title,source,sourceAttribution)=>({controls:{title,source},step:1,unit:{title,source,slides:[],study:[],exam:[],sourceAttribution},checked:[true]});
 const draft=await prep('save',null,null,makeDraft('教材甲',source1,safe));
 const read=(await prep('read',draft.id)).snapshot;
 assert.deepEqual(read.unit.sourceAttribution,safe);
 assert.deepEqual((await prep('list')).items.find(r=>r.id===draft.id).sourceAttribution,safe);
 const unsafe=['javascript:alert(1)','data:text/html,<script>alert(1)</script>','http://publisher.example.org','https://owner:pass@publisher.example.org/', 'https://127.0.0.1:443/', 'https://private.local/a','https://publisher.example.org/?token=secret','https://publisher.example.org/#access_token=secret','https://publisher.example.org/?%74oken=x','https://publisher.example.org\\@evil.org/a'];
 for(const [i,url] of unsafe.entries()){
  const x=await mat('save',null,{title:'危險網址測試'+i,source:source2,sourceAttribution:{author:'可保留的作者',url}});
  assert.deepEqual((await mat('read',x.id)).sourceAttribution,{author:'可保留的作者'},'drop only the unsafe URL');
 }
 const badDraft=await prep('save',null,null,makeDraft('教材乙',source2,{url:unsafe[0]}));
 assert(!('sourceAttribution' in (await prep('read',badDraft.id)).snapshot.unit));
 const v1=await snapshot(id(11),'study',{...shell,sourceAttribution:{...safe,internal:'omit'}});
 const v2=await snapshot(id(12),'study',{...shell,title:'教材乙',source:source2});
 const v3=await snapshot(id(13),'study',{...shell,sourceAttribution:{url:unsafe[1]}});
 const ex=await snapshot(id(14),'exam',{...shell,sourceAttribution:safe,exam:[{type:'reading',prompt:'測試題',options:['甲','乙'],answer:0}]});
 assert.equal((await snapshot(id(11),'study',{...shell,sourceAttribution:safe})).id,v1.id,'canonical source metadata in immutable request hash');
 const ready=await scalar('select public.huayu_launch_material_readiness() j');
 assert.deepEqual(ready.find(r=>r.id===v1.id).sourceAttribution,safe);
 assert.equal(ready.find(r=>r.id===v2.id).sourceAttribution,null);
 assert.deepEqual(ready.find(r=>r.id===draft.id).sourceAttribution,safe);
 // Change the library, not the approved snapshot. Explicit clear allowed.
 await mat('save',a.id,{title:'教材甲',source:source1,sourceAttribution:{publisher:'新版機構'}});
 assert.deepEqual((await mat('read',a.id)).sourceAttribution,{publisher:'新版機構'});
 await mat('save',a.id,{title:'教材甲',source:source1,sourceAttribution:null});
 assert(!('sourceAttribution' in await mat('read',a.id)));
 await who(t2);
 assert.deepEqual((await mat('list')).items,[]);
 await assert.rejects(()=>mat('read',a.id),/Material unavailable/);
 await assert.rejects(()=>prep('read',draft.id),/Draft unavailable/);
 await admin();
 assert.deepEqual((await scalar('select data j from huayu_launch.units where id=$1::uuid',[v1.id])).sourceAttribution,safe);
 assert(!('sourceAttribution' in await scalar('select data j from huayu_launch.units where id=$1::uuid',[v2.id])));
 assert(!('sourceAttribution' in await scalar('select data j from huayu_launch.units where id=$1::uuid',[v3.id])));
 const direct=await scalar("insert into huayu_launch.units(owner,title,data) values($1,'完整課程',$2::jsonb) returning data j",[t1,{...shell,sourceAttribution:{publisher:'完整課程機構',url:unsafe[2],private:'omit'}}]);
 assert.deepEqual(direct.sourceAttribution,{publisher:'完整課程機構'});
 const tokens=['a'.repeat(64),'b'.repeat(64),'c'.repeat(64),'d'.repeat(64)];
 for(const [n,v,kind] of [[0,v1,'study'],[1,v2,'study'],[2,v3,'study'],[3,ex,'exam']]){
  await query("insert into huayu_launch.links(id,unit,owner,kind,hash) values($1::uuid,$2::uuid,$3::uuid,$4::text,sha256(convert_to($5::text,'UTF8')))",[id(40+n),v.id,t1,kind,tokens[n]]);
  await query('insert into huayu_launch.allowed_links values($1::uuid,$2::uuid)',[id(40+n),s1]);
 }
 await who(s1);
 const learner=await open(tokens[0]);assert.deepEqual(learner.sourceAttribution,safe);assert(!('source' in learner));assert(!('private' in learner.sourceAttribution));
 for(let i=1;i<4;i++)assert(!('sourceAttribution' in await open(tokens[i])),'no inferred/exam/unsafe attribution');
 await assert.rejects(()=>mat('list'),/Teacher authorization required/);
 await assert.rejects(()=>prep('list'),/Teacher authorization required/);
 await who(s2);assert.equal(await open(tokens[0]),null,'unauthorized student cannot get source or content');
 await admin();await db.exec('set role anon');await assert.rejects(()=>mat('list'),/permission denied/);
 console.log('PASS optional source attribution: two materials with/without metadata, 10 unsafe URLs stripped, private draft save/read/list, old clients preserve, explicit clear, immutable versions, authorized learner-only, existing rows and exam boundary intact; migration idempotent.');
}finally{await db.close();}
