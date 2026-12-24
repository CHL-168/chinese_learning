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
for(const id of [sImage,eImage0,eOption0]){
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
await assert.rejects(rpc('read_study',{token:it,index:0}),/current class link only/);
let r=await rpc('read_study',{token:st,index:0});
assert.deepEqual(r.media,{imageId:sImage,playlistIds:[sAudio],referencePlaylistIds:[sReference]});
assert.equal(r.assets.length,3);assert.equal(await get(audioPath(sAudio)),1);assert.equal(await get(audioPath(sReader)),0);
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
console.log('PASS activity media: duplicate-safe migration, private typed upload/auth reads, signing/list deny, old snapshots/audio/recordings preserved, study allowlist per item/line, invalid membership denied, exam current-only including dynamic revocation, cross-owner refs, stored registry and strict short-release validation');

// Install an isolated slide bucket/registry fixture with the original RLS
// function anchor, then verify additive alias migration and cross-bucket grants.
await admin();
const alias=uuid(61), foreign=uuid(62), unused=uuid(63), aliasPath=imagePath(alias);
await db.exec(`
 insert into storage.buckets values('huayu-slide-scenes','huayu-slide-scenes',false,1048576,array['image/jpeg','image/png','image/webp']);
 create table huayu_launch.slide_image_assets(id uuid primary key, owner uuid, path text);
 create function huayu_launch.slide_image_can_upload(p_path text) returns boolean language sql stable security definer set search_path='' as $$select huayu_suite.is_teacher(auth.uid()) and p_path like auth.uid()::text||'/%'$$;
 create function huayu_launch.slide_image_can_download(p_path text) returns boolean language sql stable security definer set search_path='' as $$select coalesce(huayu_launch.slide_image_can_upload(p_path),false) or exists (select 1 where false)$$;
 grant execute on function huayu_launch.slide_image_can_download(text) to anon,authenticated;
 create policy slide_read_guard on storage.objects as restrictive for select to public
 using(bucket_id<>'huayu-slide-scenes' or (storage.allow_any_operation(array['object.get_authenticated','object.get_authenticated_info']) and huayu_launch.slide_image_can_download(name)));
 insert into huayu_launch.slide_image_assets values ('${alias}','${t1}','${aliasPath}'),('${foreign}','${t2}','${t2}/${foreign}.png'),('${unused}','${t1}','${imagePath(unused)}');
 insert into storage.objects values('huayu-slide-scenes','${aliasPath}','{"size":256,"mimetype":"image/png"}'),('huayu-slide-scenes','${t2}/${foreign}.png','{"size":256,"mimetype":"image/png"}'),('huayu-slide-scenes','${imagePath(unused)}','{"size":256,"mimetype":"image/png"}');
 -- Same pathname in another bucket must not be authorized by the alias grant.
 insert into storage.objects values('huayu-activity-media','${aliasPath}','{"size":256,"mimetype":"image/png"}');
`);
const aliasMigration=readFileSync(new URL('../supabase/huayu_study_slide_media_alias.sql',import.meta.url),'utf8');
await db.exec(aliasMigration);await db.exec(aliasMigration);
const linkSlide=async id=>(await q('select public.huayu_launch_activity_media_link_slide($1::uuid) j',[id]))[0].j;
const getBucket=async(bucket,p,operation='object.get_authenticated')=>{await op(operation);return(await q('select name from storage.objects where bucket_id=$1 and name=$2',[bucket,p])).length};
await who(t2);await assert.rejects(linkSlide(alias),/unavailable/);
await who(t1);assert.deepEqual(await linkSlide(alias),{ok:true,id:alias,bucket:'huayu-slide-scenes'});
assert.equal((await linkSlide(alias)).id,alias);
await assert.rejects(linkSlide(foreign),/unavailable/);
assert.deepEqual((await rpc('resolve',{ids:[alias]})).assets,[{id:alias,path:aliasPath,bucket:'huayu-slide-scenes'}]);
const aliasDoc={...shell,study:[{prompt:'看圖說話',imageId:alias}]};
const aliasUnit=(await snapshot(uuid(64),'study',aliasDoc)).id;
await admin();const aliasLink=uuid(65), aliasToken='b'.repeat(64);
await q("insert into huayu_launch.links(id,unit,owner,kind,hash) values($1::uuid,$2::uuid,$3::uuid,'study',sha256(convert_to($4::text,'UTF8')))",[aliasLink,aliasUnit,t1,aliasToken]);
await q("insert into huayu_launch.allowed_links values($1::uuid,$2::uuid)",[aliasLink,l1]);
await q("insert into huayu_launch.class_invite_tokens values($1::uuid,$2::text)",[aliasLink,aliasToken]);
await who(l1);assert.equal(await getBucket('huayu-slide-scenes',aliasPath),0);
await assert.rejects(linkSlide(alias),/Teacher only/);
assert.deepEqual((await rpc('read_study',{token:aliasToken,index:0})).assets,[{id:alias,path:aliasPath,bucket:'huayu-slide-scenes'}]);
assert.equal(await getBucket('huayu-slide-scenes',aliasPath),1);
assert.equal(await getBucket('huayu-activity-media',aliasPath),0);
assert.equal(await getBucket('huayu-slide-scenes',aliasPath,'object.list'),0);
assert.equal(await getBucket('huayu-slide-scenes',imagePath(unused)),0);
await who(l2);await assert.rejects(rpc('read_study',{token:aliasToken,index:0}),/Media access unavailable/);
assert.equal(await getBucket('huayu-slide-scenes',aliasPath),0);
await who('','anon');assert.equal(await getBucket('huayu-slide-scenes',aliasPath),0);
await admin();await q("update huayu_launch.links set closed=true where id=$1::uuid",[aliasLink]);
await who(l1);assert.equal(await getBucket('huayu-slide-scenes',aliasPath),0);
await admin();assert.equal((await q("select count(*)::int n from huayu_launch.activity_media_assets where id=$1 and bucket='huayu-slide-scenes'",[alias]))[0].n,1);
assert.equal((await q("select count(*)::int n from storage.objects where bucket_id='huayu-slide-scenes' and name=$1",[aliasPath]))[0].n,1);
console.log('PASS slide-to-study alias: same immutable UUID, no uploads, teacher owner only, student reads only after scoped link grant, bucket-specific access, revoked after close, old releases preserved');
// Video stimulus registry, current item revocation and strict subtype ownership.
await admin();await db.exec(`create function public.huayu_launch_open(p_token text) returns jsonb language sql stable security definer set search_path='' as $$ select jsonb_build_object('hasStoredMedia',false,'stimulus',case when v->>'type'!='listening' then v->>'stimulus' end) from huayu_launch.units u, huayu_launch.links l, lateral jsonb_array_elements(u.data->'exam') v where l.unit=u.id and huayu_launch.activity_media_canonical_token(l.id)=p_token and (huayu_launch.entry(p_token,auth.uid())).id=l.id limit 1 $$;`);
const videoMigration=readFileSync(new URL('../supabase/huayu_assessment_video_storage.sql',import.meta.url),'utf8');
await db.exec(videoMigration);await db.exec(videoMigration);
const vid=uuid(71),vpath=t1+'/'+vid+'.mp4',badVid=uuid(72),wrongPath=t1+'/'+badVid+'.vwebm';
await who(t1);await obj(vpath,'video/mp4');assert.equal((await rpc('register',{id:vid,path:vpath})).ok,true);
await obj(wrongPath,'audio/webm');await assert.rejects(rpc('register',{id:badVid,path:wrongPath}),/type or size/);
await who(t2);assert.deepEqual((await rpc('resolve',{ids:[vid]})).assets,[]);
await admin();const vunit=uuid(73),vl=uuid(74),vw=uuid(75),vt='a'.repeat(64);
const videoBank=[{type:'speaking',tocflType:'a-speak-video',prompt:'Describe this',videoId:vid,videoBrief:'PRIVATE SCRIPT',stimulus:'PRIVATE SCRIPT'},{type:'speaking',prompt:'Describe another'}];
await assert.rejects(q("insert into huayu_launch.units(id,owner,data) values($1,$2,$3)",[uuid(76),t2,{exam:videoBank}]),/video reference/);
await assert.rejects(q("insert into huayu_launch.units(id,owner,data) values($1,$2,$3)",[uuid(77),t1,{study:[{prompt:'Not allowed',videoId:vid}]}]),/video reference/);
await q("insert into huayu_launch.units(id,owner,data) values($1,$2,$3)",[vunit,t1,{exam:videoBank}]);
await q("insert into huayu_launch.links(id,unit,owner,kind,hash) values($1,$2,$3,'exam',sha256(convert_to($4,'UTF8')))",[vl,vunit,t1,vt]);
await q("insert into huayu_launch.allowed_links values($1,$2)",[vl,l1]);await q("insert into huayu_launch.class_invite_tokens values($1,$2)",[vl,vt]);
await q("insert into huayu_launch.work(id,link,student) values($1,$2,$3)",[vw,vl,l1]);await q("insert into huayu_launch.exam_forward_state values($1,0,md5(($2::jsonb)::text))",[vw,videoBank]);
await who(l1);assert.equal(await get(vpath),0);
const opened=(await q('select public.huayu_launch_open($1::text) d',[vt]))[0].d;assert.equal(opened.stimulus,null);assert.equal(opened.hasStoredVideo,true);assert.equal(opened.videoId,undefined);assert.equal(opened.videoBrief,undefined);
const vg=await rpc('read_exam',{token:vt,work:vw,index:0});assert.deepEqual(vg.media,{videoId:vid});assert.deepEqual(vg.assets,[{id:vid,path:vpath}]);assert.equal(await get(vpath),1);assert.equal(await get(vpath,'object.list'),0);
await who(l2);await assert.rejects(rpc('read_exam',{token:vt,work:vw,index:0}),/Media access unavailable/);assert.equal(await get(vpath),0);
await admin();assert.equal((await q('select data from huayu_launch.units where id=$1',[vunit]))[0].data.exam[0].stimulus,'PRIVATE SCRIPT');await q('update huayu_launch.exam_forward_state set next_index=1 where work_id=$1',[vw]);await who(l1);assert.equal(await get(vpath),0);await assert.rejects(rpc('read_exam',{token:vt,work:vw,index:0}),/Only current/);
console.log('PASS assessment private video: typed ownership and descriptor; cross-owner/cross-kind denial; current cursor and object list revoked');
await db.close();
