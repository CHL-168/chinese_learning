import { readFileSync,existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
const PGlite = (await import(process.env.PGLITE_FILE || '@electric-sql/pglite')).PGlite;
const db=new PGlite();
const src=readFileSync(process.argv[2] || new URL('../supabase/huayu_study_audio_snapshot_phase2.sql',import.meta.url),'utf8');
const migration=readFileSync(process.argv[3] || new URL('../supabase/huayu_activity_media_storage.sql',import.meta.url),'utf8');
const uuid=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const t1=uuid(1),t2=uuid(2),l1=uuid(3),l2=uuid(4);
const studyLink=uuid(5),examLink=uuid(6),invalidLink=uuid(7),work=uuid(8);
const st='e'.repeat(64),et='f'.repeat(64),it='d'.repeat(64);
const sAudio=uuid(11),sImage=uuid(12),sReader=uuid(13),sReference=uuid(14),eVoice0=uuid(15),eImage0=uuid(16),eVoice1=uuid(17),rVoice=uuid(18),legacy=uuid(19),eOption0=uuid(20);
const clip='data:audio/mpeg;base64,SGVsbG9Xb3JsZA==';
const audioPath=(id)=>t1+'/'+id+'.mp3',imagePath=(id)=>t1+'/'+id+'.png';
const studyBody=[{prompt:'Study',example:'Answer',imageId:sImage,media:{source:'study_playlist',enabled:true,playlistIds:[sAudio]},referenceVoice:{base:'Answer',playlistIds:[sReference]},reader:{lines:[{zh:'第一句',playlistIds:[sReader]}],vocab:[],grammar:[]}}, {prompt:'Hidden',example:'Public reference here',media:{source:'study_playlist',enabled:false,playlistIds:[rVoice]},referenceVoice:{base:'not matched',playlistIds:[rVoice]},teacherNotes:{voiceId:rVoice}}];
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
create table huayu_launch.work(id uuid primary key,link uuid references huayu_launch.links,student uuid,done boolean default false,voice jsonb default '{}',step int default 1,attempt_no int default 1,score int,total int,details jsonb,feedback text,attempt_submitted_at timestamptz,updated timestamptz default now());
create table huayu_launch.exam_forward_state(work_id uuid primary key references huayu_launch.work,next_index int default 0,bank_fingerprint text,answers jsonb default '{}',voice jsonb default '{}');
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

const attempt=readFileSync(new URL('../supabase/huayu_attempt_history.sql',import.meta.url),'utf8');
await db.exec(attempt.slice(attempt.indexOf('create or replace function huayu_launch.attempt_apply('),attempt.indexOf('revoke all on function huayu_launch.attempt_apply(')));
const itemsReview=readFileSync(new URL('../supabase/huayu_item_review.sql',import.meta.url),'utf8');
await db.exec(itemsReview.slice(itemsReview.indexOf('create table if not exists huayu_launch.item_reviews'),itemsReview.indexOf('create or replace function public.huayu_launch_item_review')));
await db.exec("create table huayu_launch.learners(id uuid primary key,owner uuid)");
await db.exec(attempt.slice(attempt.indexOf('create or replace function public.huayu_launch_item_review('),attempt.indexOf('create or replace function public.huayu_launch_history(')));
await db.exec(`insert into huayu_launch.learners values('${l1}','${t1}'),('${l2}','${t2}')`);

await db.exec("create table huayu_launch.item_choices(work_id uuid,idx int,choice int check(choice between 0 and 4),primary key(work_id,idx));create table huayu_launch.review_papers(id uuid primary key,owner uuid,title text,data jsonb)");
await db.exec(readFileSync(new URL('../supabase/huayu_exam_forward.sql',import.meta.url),'utf8'));
const whole=readFileSync(new URL('../supabase/huayu_whole_paper.sql',import.meta.url),'utf8');
const reviewSql=readFileSync(new URL('../supabase/huayu_cross_material_review.sql',import.meta.url),'utf8');
await db.exec("create table huayu_launch.teacher_material_library(id uuid,owner uuid,title text,archived_at timestamptz,material jsonb,created_at timestamptz);create table huayu_launch.teacher_archived_versions(unit uuid)");
await db.exec(reviewSql.slice(reviewSql.indexOf('create or replace function huayu_launch.review_source_banks'), reviewSql.indexOf('-- Group links')));
// Exercise the exact deployed alias topology, not only the old direct RLS helper.
const aliasSql=readFileSync(new URL('../supabase/huayu_study_slide_media_alias.sql',import.meta.url),'utf8');
await db.exec("alter table huayu_launch.activity_media_assets add column bucket text not null default 'huayu-activity-media'");
await db.exec(aliasSql.slice(aliasSql.indexOf('create or replace function huayu_launch.activity_media_grant_readable'),aliasSql.indexOf('-- Register an existing image')));
const videoMigration=new URL('../supabase/huayu_assessment_video_storage.sql',import.meta.url),withVideo=existsSync(videoMigration);
if(withVideo){await db.exec(readFileSync(videoMigration,'utf8'));await db.exec(readFileSync(videoMigration,'utf8'));}
await db.exec(whole);await db.exec(whole);
await db.exec('alter table huayu_launch.work add column attempt_started_at timestamptz default now();alter table huayu_launch.work alter column id set default gen_random_uuid()');
await db.exec(attempt.slice(attempt.indexOf('create or replace function huayu_launch.attempt_view('),attempt.indexOf('create or replace function huayu_launch.attempt_result(')));
await db.exec(attempt.slice(attempt.indexOf('create or replace function public.huayu_launch_attempts('),attempt.indexOf('create or replace function huayu_launch.attempt_apply(')));
const timed=readFileSync(new URL('../supabase/huayu_timed_assessment.sql',import.meta.url),'utf8');
await db.exec(timed);await db.exec(timed);
// Apply score-only migration to the latest deployed review definition, including study text.
const responsePhase=readFileSync(new URL('../supabase/huayu_study_responses_phase4.sql',import.meta.url),'utf8');
await db.exec(responsePhase);await db.exec(readFileSync(new URL('../supabase/huayu_history_oral_clip_count.sql',import.meta.url),'utf8'));
const batch=readFileSync(new URL('../supabase/huayu_class_roster_history.sql',import.meta.url),'utf8');
await db.exec(batch.slice(batch.indexOf('create or replace function public.huayu_launch_publish_feedback_batch'),batch.lastIndexOf('commit;')));
const scoreOnly=readFileSync(new URL('../supabase/huayu_exam_score_only.sql',import.meta.url),'utf8');
await db.exec(scoreOnly);await db.exec(scoreOnly);
const twice=readFileSync(new URL("../supabase/huayu_unit_listening_twice.sql",import.meta.url),"utf8");await db.exec(twice);await db.exec(twice);
const r98=readFileSync(new URL('../supabase/huayu_exam_receipt_recording_r98.sql',import.meta.url),'utf8');await db.exec(r98);await db.exec(r98);
assert.match((await db.query("select pg_get_functiondef('huayu_launch.activity_media_grant_readable(text,text)'::regprocedure) d")).rows[0].d,/x.deadline_at/);

const q=async(sql,args=[]) => (await db.query(sql,args)).rows;
const who=async(id,role='authenticated')=>db.exec(`reset role;set test.uid='${id}';set role ${role}`);
const group=Array.from({length:5},(_,i)=>({type:'reading',tocflType:'a-read-complete',prompt:'空'+i,stimulus:'一篇五空〔1〕〔2〕〔3〕〔4〕〔5〕',source:'課',group:'g1',options:['一','二','三','四','五','六'],answer:[5,1,2,3,4][i],reason:'解析'}));
const readTail=Array.from({length:4},(_,i)=>({type:'reading',tocflType:'a-read-comprehension',prompt:'閱讀'+i,stimulus:'閱讀',options:['甲','乙','丙','丁'],answer:1,reason:'解析',authorNotes:{private:'teacher-only'}}));
const listening=Array.from({length:9},(_,i)=>({type:'listening',tocflType:'a-list-dialogue-text',prompt:'聽力'+i,stimulus:'錄音內容',audio:clip,options:['甲','乙','丙','丁'],answer:1,reason:'解析'}));
const speaking=Array.from({length:2},(_,i)=>({type:'speaking',tocflType:'a-speak-answer',prompt:'口語'+i,reason:'老師回評'}));
const items=[...group,...readTail,...listening,...speaking];
const tail=readTail.map(({authorNotes,...x})=>x);
// Non-playable header sentinel tests only validation/state, never audible media.
// Synthetic nonplayable data with valid ID3 header. 270 KB × 2 proves the
// old 220 KB per-clip/600 KB aggregate ceiling no longer blocks full speech.
const clipSentinel='data:audio/mpeg;base64,'+Buffer.concat([Buffer.from('ID3'),randomBytes(269997)]).toString('base64');
const snapshot=async(req,kind,data)=>(await q("select public.huayu_launch_snapshot($1::uuid,$2::text,$3::jsonb) d",[req,kind,data]))[0].d;
await q("insert into huayu_launch.teacher_material_library(id,owner,title,material) values($1,$2,$3,$4)",[uuid(90),t1,shell.title,{source:shell.source}]);
shell.examBand='A';shell.tbcl='3';
const video1=uuid(91),video2=uuid(92),videoPath=t1+'/'+video1+'.mp4',alienPath=t2+'/'+video2+'.mp4';
const registerVideo=async(actor,id,path)=>{
 await who(actor);await db.exec("set test.storage_op='object.upload'");
 await q("insert into storage.objects values('huayu-activity-media',$1,jsonb_build_object('size',256,'mimetype','video/mp4'))",[path]);
 const r=await q("select public.huayu_launch_activity_media_asset('register',$1,$2,null,null,null,null,null) j",[id,path]);assert.equal(r[0].j.id,id);
};
if(withVideo){await registerVideo(t1,video1,videoPath);await registerVideo(t2,video2,alienPath);items[19]={...items[19],tocflType:'a-speak-video',videoId:video1,stimulus:'教師私有影片逐字稿'};
 await who(t1);await assert.rejects(snapshot(uuid(62),'exam',{...shell,examPaper:'half',exam:[...items.slice(0,19),{...items[19],videoId:video2}]}),/進階|video reference|影片/);
 await assert.rejects(snapshot(uuid(63),'exam',{...shell,examPaper:'half',exam:[...items.slice(0,19),{...items[19],videoId:null}]}),/進階|video reference|影片/);
}
await who(t1);
await assert.rejects(snapshot(uuid(50),'exam',{...shell,examPaper:'half',exam:items.slice(0,19)}),/卷型題數/);
await assert.rejects(snapshot(uuid(51),'exam',{...shell,examPaper:'half',exam:[{...items[0],options:[...items[0].options].reverse()},...items.slice(1)]}),/共用題組/);
await assert.rejects(snapshot(uuid(52),'exam',{...shell,examPaper:'full',exam:Array(50).fill(tail[0])}),/卷型題數/);
await assert.rejects(snapshot(uuid(59),'exam',{...shell,examPaper:'half',exam:[...items.slice(0,19),readTail[0]]}),/分科題數/);
await assert.rejects(snapshot(uuid(60),'exam',{...shell,examPaper:'half',source:'無權限教材內容'.repeat(12),exam:items}),/教材/);
await assert.rejects(snapshot(uuid(61),'exam',{...shell,examPaper:'half',exam:[items[0],{...items[1],source:'不同來源'},...items.slice(2)]}),/共用題組/);
await assert.rejects(snapshot(uuid(64),'exam',{...shell,examPaper:'half',exam:[{...items[0],group:'only-two'},{...items[1],group:'only-two'},...items.slice(2)]}),/共用題組/);
const bGroup=Array.from({length:4},(_,i)=>({type:'reading',tocflType:'b-read-cloze',prompt:'第'+(i+1)+'空',source:'課',group:'b-group',stimulus:'同一篇〔1〕〔2〕〔3〕〔4〕',options:['甲'+i,'乙'+i,'丙'+i,'丁'+i],answer:1,reason:'解析'}));
const bItems=[...bGroup,...Array.from({length:5},(_,i)=>({type:'reading',tocflType:'b-read-comprehension',prompt:'閱讀'+i,stimulus:'短文',options:['甲','乙','丙','丁'],answer:1,reason:'解析'})),...listening.map(x=>({...x,tocflType:'b-list-dialogue'})),...speaking.map(x=>({...x,tocflType:'b-speak-experience'}))];
const bApproved=(await snapshot(uuid(65),'exam',{...shell,level:'B1',tbcl:'4',examBand:'B',examPaper:'half',exam:bItems})).id;
const approved=(await snapshot(uuid(53),'exam',{...shell,examPaper:'half',exam:items})).id;
const reviewId=uuid(55),reviewItems=Array.from({length:50},(_,i)=>({...tail[i%tail.length],prompt:'總複習'+i}));
await db.exec('reset role');
await q('insert into huayu_launch.review_papers values($1,$2,$3,$4)',[reviewId,t1,shell.title,{rows:reviewItems.map((item,i)=>({item,level:shell.level,bank:uuid(i<25?80:81)}))}]);
const releaseItems=reviewItems.map((q,i)=>({...q,reviewSourceBank:uuid(i<25?80:81)}));
await who(t1);
await assert.rejects(snapshot(uuid(54),'exam',{...shell,examPaper:'review',reviewPaperId:reviewId,exam:releaseItems.map((x,i)=>i===0?{...x,answer:0}:x)}),/總複習來源不符/);
const reviewApproved=(await snapshot(uuid(56),'exam',{...shell,examPaper:'review',reviewPaperId:reviewId,exam:releaseItems})).id;
await db.exec('reset role');
const reviewLink=uuid(57),reviewToken='d'.repeat(64),reviewWork=uuid(58),reviewStudent=l1;
for(const [id,unit,token,wid] of [[examLink,approved,et,work],[reviewLink,reviewApproved,reviewToken,reviewWork]]){
 await q("insert into huayu_launch.links(id,unit,owner,kind,hash) values($1,$2,$3,'exam',sha256(convert_to($4::text,'UTF8')))",[id,unit,t1,token]);
 await q('insert into huayu_launch.allowed_links values($1,$2)',[id,l1]);
 await q('insert into huayu_launch.class_invite_tokens values($1,$2)',[id,token]);
 await q('insert into huayu_launch.work(id,link,student) values($1,$2,$3)',[wid,id,l1]);
}
const forward=async(act,token=et,wid=work,i=null,c=null)=>(await q('select public.huayu_launch_exam_forward($1,$2,$3,$4,$5,null) r',[act,token,wid,i,c]))[0].r;
const g=async(act,idx,choices=null)=>(await q('select public.huayu_launch_exam_group($1,$2,$3,$4,$5) r',[act,et,work,idx,choices]))[0].r;
await who(l1);
assert.equal((await forward('state')).total,20);
await assert.rejects(forward('commit',et,work,0,5),/Use group submission/);
const p=await g('preview',0);assert.equal(p.last,4);assert.ok(p.rows.every(x=>!('answer' in x)));
await assert.rejects(g('commit',0,[5,1]),/Invalid group choices/);
await assert.rejects(g('commit',0,[5,1,1,3,4]),/Invalid group choices/);
assert.equal((await forward('state')).next_index,0);
assert.equal((await g('commit',0,[5,1,2,3,4])).next_index,5);
assert.equal((await g('commit',0,[5,1,2,3,4])).next_index,5);
await assert.rejects(g('commit',0,[0,1,2,3,4]),/Already answered/);
await assert.rejects(g('preview',0),/current group/);
await who(l2);await assert.rejects(g('preview',0),/unavailable/);
await who(l1);
for(let i=5;i<9;i++)await forward('commit',et,work,i,1);
const play=async(act,i)=>(await q('select public.huayu_launch_exam_play($1,$2,$3,$4) r',[act,et,work,i]))[0].r;
const readAudio=(await q("select public.huayu_launch_activity_media_asset('read_exam',null,null,null,$1,$2,9,null) r",[et,work]))[0].r;assert.equal(readAudio.media.legacyAudio,clip);
const openPaper=(await q("select public.huayu_launch_open($1) r",[et]))[0].r;assert.ok(openPaper.items.every(x=>Object.keys(x).length===1));
const readState=await play('state',9);assert.equal(readState.limit,2);assert.ok(!readState.question.audio&&!readState.question.stimulus&&!readState.question.answer);
await assert.rejects(play('review',null),/not submitted/);
await assert.rejects(forward('commit',et,work,9,1),/Listening not yet played/);
assert.equal((await play('reserve',9)).used,1);
await assert.rejects(play('reserve',9),/Playback pause not elapsed/);
await assert.rejects(forward('commit',et,work,9,1),/Listening not yet played/);
assert.equal((await play('state',9)).used,1);
await assert.rejects(play('state',10),/Only current/);
const allowNextPlay=async(i)=>{await db.exec('reset role');await q("update huayu_launch.exam_forward_state set played_at=played_at||jsonb_build_object($2::int::text,clock_timestamp()-interval '6 seconds') where work_id=$1",[work,i]);await who(l1);};
await allowNextPlay(9);assert.equal((await play('reserve',9)).used,2);await assert.rejects(play('reserve',9),/Playback limit reached/);
await forward('commit',et,work,9,1);
for(let i=10;i<18;i++){await play('reserve',i);await allowNextPlay(i);await play('reserve',i);await forward('commit',et,work,i,1);}
const readVideo=async(idx)=>(await q("select public.huayu_launch_activity_media_asset('read_exam',null,null,null,$1,$2,$3,null) r",[et,work,idx]))[0].r;
const canReadVideo=async(path)=>{await db.exec("set test.storage_op='object.get_authenticated'");return (await q("select name from storage.objects where name=$1",[path])).length;};
if(withVideo){
 const open=(await q("select public.huayu_launch_open($1) r",[et]))[0].r;
 assert.equal(open.level,'A2');assert.deepEqual(open.items[19],{type:'speaking'});assert.ok(open.items.every(x=>Object.keys(x).length===1));
 await assert.rejects(readVideo(19),/current|unavailable|not available|authoriz|Assessment/i);
 assert.equal(await canReadVideo(videoPath),0);
}
for(let i=18;i<20;i++){
 if(withVideo&&i===19){const current=await play('state',19);assert.equal(current.question.hasStoredVideo,true);assert.ok(!current.question.stimulus&&!current.question.videoId);const descriptor=await readVideo(19);assert.equal(descriptor.media.videoId,video1);assert.equal(await canReadVideo(videoPath),1);assert.equal(await canReadVideo(alienPath),0);await who(l2);await assert.rejects(readVideo(19),/current|unavailable|not available|authoriz|Assessment/i);await who(l1);}
 const r=await q('select public.huayu_launch_exam_forward($1,$2,$3,$4,null,$5) r',['commit',et,work,i,clipSentinel]);assert.equal(r[0].r.next_index,i+1);
}
if(withVideo){assert.equal(await canReadVideo(videoPath),0);console.log('PASS integrated video: 20-item a-speak-video approval, private owner, no script/ID at open, exact-current access and revocation.');}else console.log('NOTE video companion migration not present on standalone assessment branch; integrated test runs when companion is merged.');

const result=await forward('submit');assert.equal((await play('review',null)).items[9].stimulus,'錄音內容');assert.equal(result.score,18);assert.equal(result.total,18);
assert.ok(result.notes.every(x=>!('reason' in x)));assert.equal(result.notes[0].review.options.length,6);assert.ok(result.notes[0].review.prompt);assert.ok(result.notes[0].review.reason);assert.equal(result.notes[9].review.stimulus,'錄音內容');assert.ok(result.notes[18].review.prompt);assert.equal(result.notes[18].review.reason,undefined);assert.equal(result.notes[18].review.options,undefined);if(withVideo)assert.equal(result.notes[19].review.stimulus,undefined);assert.ok(result.notes.every(x=>!('authorNotes' in x.review)&&!('audio' in x.review)&&!('voiceId' in x.review)));assert.equal(result.notes[0].selected,'六');assert.equal(result.notes[0].selectedIndex,5);assert.equal(result.notes[0].correctIndex,5);assert.equal(result.notes[0].answered,true);
const review=async(act,idx=null,feedback=null,score=null,token=null)=>(await q('select public.huayu_launch_item_review($1,$2,$3,$4,null,$5,$6) r',[act,token,work,idx,feedback,score]))[0].r;
assert.equal((await review('student_clip',18,null,null,et)).voice,clipSentinel);
await who(t2);await assert.rejects(review('teacher_clip',18),/Work not available/);
await who(t1);assert.equal((await review('teacher_clip',18)).voice,clipSentinel);
assert.equal((await review('teacher_items')).items.filter(x=>x.has_clip).length,2);
await review('teacher_draft',18,'草稿回饋',2);
await who(l1);assert.equal((await review('student_state',null,null,null,et)).items[0].feedback,null);
await who(t1);await review('teacher_publish',18,'教師人工回饋',2);
await who(l1);assert.equal((await review('student_state',null,null,null,et)).items[0].feedback,'教師人工回饋');assert.equal((await review('student_state',null,null,null,et)).items[0].score,2);
await who(t1);
await assert.rejects(review('teacher_publish',0,'不應逐題寫回饋',null),/Submitted speaking response required/);
await assert.rejects(review('teacher_publish',19,'只有文字',null),/Speaking score required/);
await review('teacher_publish',18,'',0); // optional empty comment and a valid score of zero
await review('teacher_draft',19,'',3);
await who(l1);assert.equal((await review('student_state',null,null,null,et)).items.find(x=>x.index===18).score,0);assert.equal((await review('student_state',null,null,null,et)).items.find(x=>x.index===19).score,null);
await who(t2);await assert.rejects(q("select public.huayu_launch_publish_feedback_batch($1,$2::jsonb) r",[work,JSON.stringify([{idx:19,feedback:'',score:3}])]),/Work not available/);
await who(t1);
assert.equal((await q("select public.huayu_launch_publish_feedback_batch($1,$2::jsonb) r",[work,JSON.stringify([{idx:19,feedback:'',score:3}])]))[0].r.published,1);
await who(l1);assert.equal((await review('student_state',null,null,null,et)).items.find(x=>x.index===19).score,3);


assert.equal((await forward('state',reviewToken,reviewWork)).total,50);
for(let i=0;i<50;i++)await forward('commit',reviewToken,reviewWork,i,1);
assert.equal((await forward('submit',reviewToken,reviewWork)).score,50);
await db.exec('reset role');
const namespace=(await q("select huayu_launch.review_release_items($1::jsonb) d",[[{bank:uuid(80),item:group[0]},{bank:uuid(81),item:group[0]}]]))[0].d;
assert.notEqual(namespace[0].group,namespace[1].group);assert.equal(namespace[0].prompt,namespace[1].prompt);
assert.ok(!(await q("select has_function_privilege('anon','public.huayu_launch_exam_group(text,text,uuid,int,jsonb)','EXECUTE') r"))[0].r);
assert.equal((await q('select count(*)::int n from huayu_launch.item_choices'))[0].n,68);
assert.ok((await q('select data from huayu_launch.units where id=$1',[approved]))[0].data.exam.every(x=>!('authorNotes' in x)));
console.log('PASS: frozen 20/50, immutable approved review rows, six-choice atomic grouped answer, idempotent retry, no backtracking, cross-student deny and scores');

await who(t1);
await assert.rejects(snapshot(uuid(120),'exam',{...shell,examPaper:'half',exam:items,examTimeMinutes:0}),/Invalid classroom time limit/);
const timedUnit=(await snapshot(uuid(121),'exam',{...shell,examPaper:'half',exam:items,examTimeMinutes:5})).id;
const timedReview=(await snapshot(uuid(122),'exam',{...shell,examPaper:'review',reviewPaperId:reviewId,exam:releaseItems,examTimeMinutes:30})).id;
await db.exec('reset role');
const timedLink=uuid(123),timedToken='f1'.repeat(32),timedWork=uuid(124);
const timedReviewLink=uuid(125),timedReviewToken='f2'.repeat(32),timedReviewWork=uuid(126);
for(const [id,unit,token,wid] of [[timedLink,timedUnit,timedToken,timedWork],[timedReviewLink,timedReview,timedReviewToken,timedReviewWork]]){
 await q("insert into huayu_launch.links(id,unit,owner,kind,hash) values($1,$2,$3,'exam',sha256(convert_to($4::text,'UTF8')))",[id,unit,t1,token]);
 await q('insert into huayu_launch.allowed_links values($1,$2)',[id,l1]);
 await q('insert into huayu_launch.class_invite_tokens values($1,$2)',[id,token]);
 await q('insert into huayu_launch.work(id,link,student) values($1,$2,$3)',[wid,id,l1]);
}
await who(l1);
const timedState=await forward('state',timedToken,timedWork);
assert.equal(timedState.total,20);assert.ok(Date.parse(timedState.deadlineAt)-Date.parse(timedState.serverNow)>290000);
assert.equal((await forward('state',timedToken,timedWork)).deadlineAt,timedState.deadlineAt);
assert.equal((await q("select public.huayu_launch_exam_group('commit',$1,$2,0,$3) r",[timedToken,timedWork,[5,1,2,3,4]]))[0].r.next_index,5);
await db.exec('reset role');await q("update huayu_launch.exam_forward_state set deadline_at=clock_timestamp()-interval '1s' where work_id=$1",[timedWork]);
await who(l1);
const expired=await forward('commit',timedToken,timedWork,5,1);
assert.equal(expired.timedEnd,'expired');assert.equal(expired.score,5);assert.equal(expired.total,18);assert.equal(expired.notes[0].selected,'六');assert.equal(expired.notes[0].answered,true);assert.equal(expired.notes[5].answered,false);assert.equal(expired.notes[5].selected,null);assert.equal(expired.notes[18].status,'unanswered');
await assert.rejects(forward('commit',timedToken,timedWork,5,1),/already submitted/);
await assert.rejects(q("select public.huayu_launch_attempts('repeat',$1,$2)",[timedToken,timedWork]),/Teacher makeup/);
await who(t2);await assert.rejects(q("select public.huayu_launch_timed_makeup($1,'allow')",[timedWork]),/Work unavailable/);
await who(t1);assert.ok((await q("select public.huayu_launch_timed_makeup($1,'allow') r",[timedWork]))[0].r.allowed);
await who(l1);const makeup=(await q("select public.huayu_launch_attempts('repeat',$1,$2) r",[timedToken,timedWork]))[0].r.current;
assert.equal(makeup.number,2);assert.ok((await forward('state',timedToken,makeup.id)).deadlineAt);
await q("select public.huayu_launch_exam_group('commit',$1,$2,0,$3)",[timedToken,makeup.id,[5,1,2,3,4]]);
for(let i=5;i<9;i++)await forward('commit',timedToken,makeup.id,i,1);
await db.exec('reset role');await q("update huayu_launch.exam_forward_state set deadline_at=clock_timestamp()-interval '1s' where work_id=$1",[makeup.id]);
await who(l1);
await assert.rejects(q("select public.huayu_launch_activity_media_asset('read_exam',null,null,null,$1,$2,9,null)",[timedToken,makeup.id]),/current assessment/);
const latePlay=(await q("select public.huayu_launch_exam_play('reserve',$1,$2,9) r",[timedToken,makeup.id]))[0].r;
assert.equal(latePlay.done,true);assert.equal(latePlay.timedEnd,'expired');assert.equal(latePlay.notes[9].answered,false);assert.equal(latePlay.score,9);
await assert.rejects(q("select public.huayu_launch_exam_play('reserve',$1,$2,9)",[timedToken,makeup.id]),/unavailable/);
await forward('state',timedReviewToken,timedReviewWork);await forward('commit',timedReviewToken,timedReviewWork,0,1);
await who(t1);await q("select public.huayu_launch_timed_makeup($1,'allow')",[timedReviewWork]);await who(l1);
const stopped=await forward('state',timedReviewToken,timedReviewWork);assert.equal(stopped.timedEnd,'interrupted');assert.equal(stopped.score,1);assert.equal(stopped.total,50);
console.log('PASS timed: fixed deadline, expired partial score, late writes denied, teacher-only makeup, interrupted 50 review preserved.');
await db.exec('reset role');const bLink=uuid(130),bTok='ca'.repeat(32),bWork=uuid(131);
await q("insert into huayu_launch.links(id,unit,owner,kind,hash) values($1,$2,$3,'exam',sha256(convert_to($4::text,'UTF8')))",[bLink,bApproved,t1,bTok]);
await q('insert into huayu_launch.allowed_links values($1,$2)',[bLink,l1]);await q('insert into huayu_launch.class_invite_tokens values($1,$2)',[bLink,bTok]);await q('insert into huayu_launch.work(id,link,student) values($1,$2,$3)',[bWork,bLink,l1]);
await who(l1);await forward('state',bTok,bWork);
const bg=(await q("select public.huayu_launch_exam_group('preview',$1,$2,0,null) r",[bTok,bWork]))[0].r;
assert.equal(bg.unique,false);assert.deepEqual(bg.rows.map(x=>x.options),bGroup.map(x=>x.options));assert.ok(bg.rows.every(x=>!('answer' in x)));
const br=(await q("select public.huayu_launch_exam_group('commit',$1,$2,0,$3) r",[bTok,bWork,[1,1,1,1]]))[0].r;assert.equal(br.next_index,4);
for(let i=4;i<9;i++)await forward('commit',bTok,bWork,i,1);
const bPlay=async(action)=>(await q("select public.huayu_launch_exam_play($1,$2,$3,9) r",[action,bTok,bWork]))[0].r;
assert.equal((await bPlay('state')).limit,2);await bPlay('reserve');await assert.rejects(forward('commit',bTok,bWork,9,1),/Listening not yet played/);
await db.exec('reset role');await q("update huayu_launch.exam_forward_state set played_at=played_at||jsonb_build_object('9',clock_timestamp()-interval '6 seconds') where work_id=$1",[bWork]);await who(l1);
assert.equal((await bPlay('reserve')).used,2);await assert.rejects(bPlay('reserve'),/Playback limit reached/);await forward('commit',bTok,bWork,9,1);
// Pure isolated fixture: review policy keeps its original subtype-specific one-pass
// pacing. This deliberately bypasses the release generator solely to test RPC policy.
await db.exec('reset role');
const oldUnit=uuid(132),oldLink=uuid(133),oldWork=uuid(134),oldToken='cb'.repeat(32);
await q("insert into huayu_launch.units(id,owner,title,data) values($1,$2,'Review pacing fixture',$3)",[oldUnit,t1,{...shell,examPaper:'review',reviewPaperId:reviewId,exam:[listening[0],...releaseItems.slice(1)]}]);
await q("insert into huayu_launch.links(id,unit,owner,kind,hash) values($1,$2,$3,'exam',sha256(convert_to($4::text,'UTF8')))",[oldLink,oldUnit,t1,oldToken]);
await q('insert into huayu_launch.allowed_links values($1,$2)',[oldLink,l1]);await q('insert into huayu_launch.class_invite_tokens values($1,$2)',[oldLink,oldToken]);await q('insert into huayu_launch.work(id,link,student) values($1,$2,$3)',[oldWork,oldLink,l1]);
await who(l1);await forward('state',oldToken,oldWork);
const oldPlay=async(action)=>(await q("select public.huayu_launch_exam_play($1,$2,$3,0) r",[action,oldToken,oldWork]))[0].r;
assert.equal((await oldPlay('state')).limit,1);await oldPlay('reserve');await assert.rejects(oldPlay('reserve'),/Playback limit reached/);await forward('commit',oldToken,oldWork,0,1);
console.log('PASS: Band A 5 unique picks / 6 shared choices; Band B each blank has its own 4 choices and may reuse letter; both bands unit listening twice, review subtype pacing unchanged; alias media expiry guard.');
