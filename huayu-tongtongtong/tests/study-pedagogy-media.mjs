import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const PGlite = (await import(process.env.PGLITE_FILE || '@electric-sql/pglite')).PGlite;
const db=new PGlite();
const src=readFileSync(process.argv[2] || new URL('../supabase/huayu_study_audio_snapshot_phase2.sql',import.meta.url),'utf8');
const migration=readFileSync(process.argv[3] || new URL('../supabase/huayu_activity_media_storage.sql',import.meta.url),'utf8');
const uuid=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const t1=uuid(1),t2=uuid(2),l1=uuid(3),l2=uuid(4);
const studyLink=uuid(5),examLink=uuid(6),invalidLink=uuid(7),work=uuid(8);
const st='e'.repeat(64),et='f'.repeat(64),it='d'.repeat(64);
const sParallel=uuid(24),sAudio=uuid(11),sImage=uuid(12),sReader=uuid(13),sReference=uuid(14),eVoice0=uuid(15),eImage0=uuid(16),eVoice1=uuid(17),rVoice=uuid(18),legacy=uuid(19),eOption0=uuid(20);
const clip='data:audio/mpeg;base64,SGVsbG9Xb3JsZA==';
const audioPath=(id)=>t1+'/'+id+'.mp3',imagePath=(id)=>t1+'/'+id+'.png';
const studyBody=[{prompt:'Study',example:'Answer',imageId:sImage,parallelImageId:sParallel,cycleVoice:{m0q:{base:'要去哪？',playlistIds:[sAudio]},m0a:{base:'學校。',playlistIds:[sReference]}},studyCoverageId:'structure-1-a',stimulus:'公車站的情境',material:{focus:'看圖',practice:'【情境問答】\n問：要去哪？\n答：學校。',transfer:'換個情境',teacherNotes:'PRIVATE'},media:{source:'study_playlist',enabled:true,playlistIds:[sAudio]},referenceVoice:{base:'Answer',playlistIds:[sReference]},reader:{lines:[{zh:'第一句',playlistIds:[sReader]}],vocab:[],grammar:[]}}, {prompt:'Hidden',example:'Public reference here',media:{source:'study_playlist',enabled:false,playlistIds:[rVoice]},referenceVoice:{base:'not matched',playlistIds:[rVoice]},teacherNotes:{voiceId:rVoice}}];
const bank=[
 {type:'listening',prompt:'Student prompt',options:['A','B','C'],answer:0,voiceId:eVoice0,imageId:eImage0,choiceImageIds:[null,eOption0,null],teacherTranscript:{voiceId:rVoice}},
 {type:'listening',prompt:'Later prompt',options:['A','B','C'],answer:1,voiceId:eVoice1},
 {type:'speaking',prompt:'Speak',teacherRemark:{voiceId:rVoice}},
];
const shell={title:'Activity',level:'A2',sourceChecked:true,source:'本課教學素材'.repeat(20),goals:['聽得懂問題再回答']};
const base=`
create role anon;
create role authenticated;
create schema auth;create schema storage;create schema huayu_suite;create schema huayu_launch;
grant usage on schema storage to anon,authenticated;
create table auth.users(id uuid primary key);
insert into auth.users values('${t1}'),('${t2}'),('${l1}'),('${l2}');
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
create table huayu_launch.teacher_prep_drafts(id uuid primary key,owner uuid,snapshot jsonb);
create table huayu_launch.lesson_snapshots(unit uuid,owner uuid,request uuid,kind text,fingerprint bytea);
create table huayu_launch.links(id uuid primary key,unit uuid,owner uuid,kind text,hash bytea,closed boolean default false,expires timestamptz default now()+interval '1 day');
create table huayu_launch.work(id uuid primary key,link uuid references huayu_launch.links,student uuid,done boolean default false,voice jsonb default '{}');
create table huayu_launch.exam_forward_state(work_id uuid primary key references huayu_launch.work,next_index int default 0,bank_fingerprint text);
create table huayu_launch.seat_activities(link uuid,token text);
create table huayu_launch.class_invite_tokens(link uuid,token text);
create table huayu_launch.allowed_links(link uuid,student uuid,primary key(link,student));
create function huayu_launch.entry(t text,u uuid) returns huayu_launch.links language sql stable as $$
 select l from huayu_launch.links l join huayu_launch.allowed_links x on x.link=l.id and x.student=u
 where l.hash=sha256(convert_to(t,'UTF8')) and l.expires>now() and not l.closed $$;
create function huayu_launch.audio(t text) returns boolean language sql stable as $$select t like 'data:audio/%'$$;
create function huayu_launch.study_audio_refs(v jsonb) returns jsonb language sql stable as $$select case when jsonb_typeof(v)='array' then v else '[]'::jsonb end$$;
create function huayu_launch.study_owned_audio_refs(o uuid,v jsonb) returns boolean language sql stable as $$select v=to_jsonb(array[repeat('a',64)])$$;
`;
await db.exec(base);
await db.exec(src.slice(src.indexOf('create or replace function huayu_launch.snapshot_reader_data'),src.indexOf('-- The existing learner-entry')));
await db.exec(migration);
await db.exec(migration);
const openSrc=readFileSync(process.argv[4] || new URL('../supabase/huayu_independent_activity_snapshot.sql',import.meta.url),'utf8');
await db.exec(openSrc.slice(openSrc.indexOf('CREATE OR REPLACE FUNCTION public.huayu_launch_open(p_token text)'),openSrc.indexOf('-- Non-seat class grants')));
const openPatch=readFileSync(process.argv[5]||new URL('../supabase/huayu_activity_media_open_readiness.sql',import.meta.url),'utf8');
await db.exec(openPatch);
await db.exec(openPatch);
// Real production has the assessment video extension, so exercise the exact
// migration ordering in addition to the older baseline fixture.
const withVideo=process.env.HUAYU_TEST_OLD_MEDIA!=='1';
if(withVideo)await db.exec(readFileSync(new URL('../supabase/huayu_assessment_video_storage.sql',import.meta.url),'utf8'));
const pedagogy=readFileSync(new URL('../supabase/huayu_study_pedagogy_scenes.sql',import.meta.url),'utf8');
await db.exec(pedagogy);await db.exec(pedagogy);
if(withVideo){const proof=(await db.query("select pg_get_functiondef('public.huayu_launch_activity_media_asset(text,uuid,text,uuid[],text,uuid,integer,integer)'::regprocedure) d")).rows[0].d;assert(proof.includes("jsonb_build_array(media->'imageId',media->'voiceId',media->'videoId')"));assert(proof.includes("jsonb_build_array(media->'parallelImageId')"));}
const q=async(sql,args=[]) => (await db.query(sql,args)).rows;
const admin=()=>db.exec('reset role');
const who=(actor,role='authenticated')=>db.exec(`reset role;set test.uid='${actor}';set role ${role}`);
const op=(operation)=>db.exec(`set test.storage_op='${operation}'`);
const get=async (p,operation='object.get_authenticated')=>{await op(operation);return (await q("select name from storage.objects where name=$1",[p])).length;};
const obj=async (p,mime,operation='object.upload')=>{await op(operation);return q("insert into storage.objects values('huayu-activity-media',$1,jsonb_build_object('size',256,'mimetype',$2::text))",[p,mime]);};
const rpc=async(act,opt={})=>(await q("select public.huayu_launch_activity_media_asset($1::text,$2::uuid,$3::text,$4::uuid[],$5::text,$6::uuid,$7::integer,$8::integer) j",[act,opt.id||null,opt.path||null,opt.ids||null,opt.token||null,opt.work||null,opt.index??null,opt.line??null]))[0].j;
const snapshot=async(req,kind,data)=>(await q("select public.huayu_launch_snapshot($1::uuid,$2::text,$3::jsonb) d",[req,kind,data]))[0].d;
await who(t1);
assert.equal((await q("select public.huayu_launch_activity_media_storage_status() d"))[0].d.bucket,'huayu-activity-media');
for(const id of [sAudio,sReader,sReference,eVoice0,eVoice1,rVoice]){
 const path=audioPath(id);await obj(path,'audio/mpeg');assert.equal(await get(path),1);assert.equal((await rpc('register',{id,path})).id,id);
}
for(const id of [sImage,sParallel,eImage0,eOption0]){
 const path=imagePath(id);await obj(path,'image/png');await rpc('register',{id,path});
}
await obj(t1+'/'+uuid(26)+'.wav','audio/x-wav');
assert.equal((await rpc('register',{id:uuid(26),path:t1+'/'+uuid(26)+'.wav'})).ok,true);
await assert.rejects(obj(t1+'/'+uuid(27)+'.wav','audio/wav','object.sign_upload_url'),/row-level security/);
assert.equal(await get(audioPath(sAudio),'object.sign'),0);
assert.equal(await get(audioPath(sAudio),'object.list'),0);
assert.equal((await q("update storage.objects set name=name where name=$1 returning name",[audioPath(sAudio)])).length,0);
assert.equal((await q("delete from storage.objects where name=$1 returning name",[audioPath(sAudio)])).length,0);
assert.equal((await rpc('resolve',{ids:[sAudio]})).assets[0].path,audioPath(sAudio));
const study=(await snapshot(uuid(30),'study',{...shell,study:studyBody})).id;
const exam=(await snapshot(uuid(31),'exam',{...shell,exam:bank})).id;
assert.equal((await snapshot(uuid(31),'exam',{...shell,exam:bank})).id,exam);
const legacyExam=(await snapshot(uuid(32),'exam',{...shell,exam:[{type:'listening',prompt:'Legacy',options:['A','B'],answer:1,audio:clip}]})).id;
const legacyStudy=(await snapshot(uuid(33),'study',{...shell,study:[{prompt:'Legacy',media:{source:'study_playlist',enabled:true,playlist:['a'.repeat(64)]}}]})).id;
await assert.rejects(snapshot(uuid(34),'exam',{...shell,exam:[{...bank[0],voiceId:sImage}]}),/缺聽力音檔/);
await assert.rejects(snapshot(uuid(35),'study',{...shell,study:[{...studyBody[0],imageId:uuid(99)}]}),/image reference is missing/);
await assert.rejects(snapshot(uuid(36),'exam',{...shell,exam:[{...bank[0],choiceImageIds:[eOption0]}]}),/option image references/);
await assert.rejects(snapshot(uuid(37),'exam',{...shell,exam:[{...bank[0],tocflType:'a-list-picture'}]}),/需要進階/);
await assert.rejects(snapshot(uuid(38),'study',{...shell,study:[{...studyBody[0],parallelImageId:uuid(99)}]}),/Parallel study image/);
await assert.rejects(snapshot(uuid(39),'study',{...shell,study:[{...studyBody[0],parallelImageId:sImage}]}),/Parallel study image/);
await assert.rejects(snapshot(uuid(40),'study',{...shell,study:[{...studyBody[0],parallelImageId:sAudio}]}),/Parallel study image/);
await assert.rejects(snapshot(uuid(41),'study',{...shell,study:[{...studyBody[0],cycleVoice:{m0q:{base:'問句',playlistIds:[sImage]}}}]}),/Study cycle audio references invalid/);
// Release validation never blocks a private draft; an explicitly revised
// learning package, unlike the legacy record above, needs both images and all voices.
await admin();
const teaching={...studyBody[0],studyPedagogyRequired:true,studySceneRequired:true,
 reader:{...studyBody[0].reader,learningPlan:[{id:'structure-1-a',kind:'structure',title:'測試構式'}]},
 material:{practice:'【情境問答】\n問：要去哪？\n答：學校。\n問：怎麼去？\n答：搭公車。',transfer:'【平行情境】\n情境：朋友要出門。\n問：朋友去哪？\n答：公園。'},
 cycleVoice:Object.fromEntries(['要去哪？','學校。','怎麼去？','搭公車。','朋友去哪？','公園。'].map((base,i)=>[['m0q','m0a','m1q','m1a','p0q','p0a'][i],{base,playlistIds:[sAudio]}]))};
// The exact formal draft guard permits a missing slot; an empty pending
// playback entry is illegal. Partial registered media is private input state,
// never part of cycleVoice until all owned files are ready.
const pendingCycle={...teaching,cycleVoice:{...teaching.cycleVoice},audioJobAssets:{partial:sAudio}};
delete pendingCycle.cycleVoice.m0q;
await q("select huayu_launch.assert_activity_media($1,$2::jsonb)",[t1,{study:[pendingCycle]}]);
await assert.rejects(q("select huayu_launch.assert_activity_media($1,$2::jsonb)",[t1,{study:[{...pendingCycle,cycleVoice:{...pendingCycle.cycleVoice,m0q:{base:'要去哪？',audioStatus:'pending',playlistIds:[]}}}]}]),/Study cycle audio references invalid/);
await q("select huayu_launch.assert_activity_media($1,$2::jsonb)",[t1,{study:[teaching]}]);
const insert=async(v)=>q("insert into huayu_launch.units(owner,title,data) values($1,'pedagogy',$2::jsonb) returning id",[t1,{...shell,study:[v]}]);
await assert.rejects(insert({...teaching,cycleVoice:{}}),/問答語音尚未確認/);
const {parallelImageId,...noParallel}=teaching;
await assert.rejects(insert(noParallel),/尚缺主要／平行情境圖/);
assert.equal((await insert(teaching)).length,1);
await who(t2);assert.equal((await rpc('resolve',{ids:[sAudio]})).assets.length,0);assert.equal(await get(audioPath(sAudio)),0);
await admin();
let d=(await q("select data from huayu_launch.units where id=$1::uuid",[study]))[0].data;
assert.deepEqual(d.study[0].reader.lines[0].playlistIds,[sReader]);
assert.deepEqual(d.study[0].referenceVoice.playlistIds,[sReference]);
assert.equal((await q("select data->'exam'->0->>'audio' a from huayu_launch.units where id=$1::uuid",[legacyExam]))[0].a,clip);
assert.deepEqual((await q("select data#>'{study,0,media,playlist}' a from huayu_launch.units where id=$1::uuid",[legacyStudy]))[0].a,['a'.repeat(64)]);
for(const [id,unit,kind,token] of [[studyLink,study,'study',st],[examLink,exam,'exam',et],[invalidLink,study,'study',it]]){
 await q("insert into huayu_launch.links(id,unit,owner,kind,hash) values($1::uuid,$2::uuid,$3::uuid,$4::text,sha256(convert_to($5::text,'UTF8')))",[id,unit,t1,kind,token]);
 await q("insert into huayu_launch.allowed_links values($1::uuid,$2::uuid)",[id,l1]);
 if(id!==invalidLink) await q("insert into huayu_launch.class_invite_tokens values($1::uuid,$2::text)",[id,token]);
}
await q("insert into huayu_launch.work(id,link,student,voice) values($1::uuid,$2::uuid,$3::uuid,$4::jsonb)",[work,examLink,l1,{historical:clip}]);
await q("insert into huayu_launch.exam_forward_state(work_id,bank_fingerprint) select $1::uuid,md5((data->'exam')::text) from huayu_launch.units where id=$2::uuid",[work,exam]);
await who(l1);
assert.equal(await get(audioPath(sAudio)),0);
const initial=(await q("select public.huayu_launch_open($1::text) d",[et]))[0].d;
assert.equal(initial.items[0].hasStoredAudio,true);
assert.equal(initial.items[1].hasStoredAudio,true);
assert.equal(initial.items[2].hasStoredAudio,false);
assert.deepEqual(initial.items.map(x=>x.hasStoredMedia),[true,true,false]);
assert.equal(initial.items[0].audio,null);
assert.equal(initial.items[0].voiceId,undefined);
assert.equal(initial.items[0].imageId,undefined);
assert.equal(initial.items[0].teacherTranscript,undefined);
assert.equal(initial.items[0].answer,undefined);
assert.equal(await get(audioPath(eVoice0)),0); // Initial manifest didn't grant any media.
assert.equal(await get(audioPath(eVoice1)),0);
await assert.rejects(rpc('read_study',{token:it,index:0}),/current class link only/);
const self=(await q("select public.huayu_launch_open($1::text) d",[st]))[0].d;
assert.equal(self.items[0].hasStudyScene,true);
assert.equal(self.items[0].hasParallelScene,true);assert.equal(self.items[0].hasCycleAudio,true);assert.equal(self.items[0].cycleVoice,undefined);
assert.equal(self.items[0].parallelImageId,undefined);
assert.equal(self.items[0].material.teacherNotes,undefined);
assert.equal(self.items[0].material.practice,studyBody[0].material.practice);
assert.equal(await get(imagePath(sParallel)),0);
let r=await rpc('read_study',{token:st,index:0});
assert.deepEqual(r.media,{imageId:sImage,parallelImageId:sParallel,cycleVoice:studyBody[0].cycleVoice,playlistIds:[sAudio],referencePlaylistIds:[sReference]});
assert.equal(r.assets.length,4);assert.equal(await get(imagePath(sParallel)),1);assert.equal(await get(audioPath(sAudio)),1);assert.equal(await get(audioPath(sReader)),0);
r=await rpc('read_study',{token:st,line:0});assert.deepEqual(r.media,{reader:[{index:0,playlistIds:[sReader]}]});assert.equal(await get(audioPath(sReader)),1);
assert.deepEqual((await rpc('read_study',{token:st,index:1})).media,{});
assert.equal(await get(audioPath(rVoice)),0);
await assert.rejects(rpc('read_exam',{token:et,work,index:1}),/Only current/);
await assert.rejects(rpc('read_exam',{token:et,work:uuid(90),index:0}),/Only current/);
r=await rpc('read_exam',{token:et,work,index:0});
assert.deepEqual(r.media,{voiceId:eVoice0,imageId:eImage0,choiceImageIds:[null,eOption0,null]});
assert.equal(await get(audioPath(eVoice0)),1);assert.equal(await get(audioPath(eVoice1)),0);assert.equal(await get(audioPath(rVoice)),0);
await who(l2);await assert.rejects(rpc('read_exam',{token:et,work,index:0}),/Media access unavailable/);assert.equal(await get(audioPath(eVoice0)),0);
await who('','anon');assert.equal(await get(audioPath(sAudio)),0);
await admin();await q("update huayu_launch.exam_forward_state set next_index=1");
await who(l1);assert.equal(await get(audioPath(eVoice0)),0);await assert.rejects(rpc('read_exam',{token:et,work,index:0}),/Only current/);
assert.equal((await rpc('read_exam',{token:et,work,index:1})).assets[0].id,eVoice1);
await admin();await q("update huayu_launch.work set done=true");await q("delete from huayu_launch.allowed_links where link=$1::uuid",[studyLink]);
assert.equal((await q("select voice from huayu_launch.work where id=$1::uuid",[work]))[0].voice.historical,clip);
await who(l1);assert.equal(await get(audioPath(eVoice1)),0);assert.equal(await get(audioPath(sAudio)),0);
console.log('PASS separate private parallel-scene alias, saved snapshot, learner-only manifest, exact class grants, wrong-kind/same/foreign ID denied; stored-listening readiness (doubly apply, only boolean, no file access or IDs), plus activity media: duplicate-safe migration, private typed upload/auth reads, signing/list deny, old snapshots/audio/recordings preserved, study allowlist per item/line, invalid membership denied, exam current-only including dynamic revocation, cross-owner refs, stored registry and strict short-release validation');
