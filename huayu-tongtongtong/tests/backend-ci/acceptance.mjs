// Real HTTP acceptance. All endpoints are loopback; only synthetic accounts.
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const {API_URL,ANON_KEY,SERVICE_ROLE_KEY,DB_URL}=process.env;
for(const value of [API_URL,DB_URL])assert(['127.0.0.1','localhost','::1','[::1]'].includes(new URL(value).hostname),'No remote API/DB is allowed');
assert(ANON_KEY && SERVICE_ROLE_KEY && ANON_KEY!==SERVICE_ROLE_KEY);
const origin='https://chl-168.github.io', hex=()=>randomBytes(32).toString('hex');
const url=new URL(API_URL);assert(['http:','https:'].includes(url.protocol));
const safeUUID=id=>{assert.match(id,/^[a-f0-9-]{36}$/);return id};
async function call(path,body,{token=ANON_KEY,apiKey=ANON_KEY,method='POST',expected=200,customOrigin=origin,mime='application/json',binary=false,responseBytes=false}={}){
 const response=await fetch(API_URL+path,{method,headers:{apikey:apiKey,authorization:'Bearer '+token,origin:customOrigin,'content-type':mime},body:body===undefined?undefined:binary?body:JSON.stringify(body),signal:AbortSignal.timeout(60_000)});
 const kind=response.headers.get('content-type')||'';
 const raw=responseBytes?Buffer.from(await response.arrayBuffer()):await response.text();
 // Never print any token, opaque envelope, Auth secret, or response body.
 if (expected===200) assert(response.ok,`${path.split('?')[0]} expected success, got HTTP ${response.status}`);
 else if (expected==='denied') assert(response.status>=400&&response.status<500,`${path} must deny, got HTTP ${response.status}`);
 else assert.equal(response.status,expected,`${path} status`);
 if (responseBytes)return {bytes:raw,type:kind,status:response.status};
 let data;try{data=JSON.parse(raw)}catch{data=null}
 return {data,status:response.status,type:kind};
}
const rpc=(name,args,teacher,expected=200)=>call('/rest/v1/rpc/huayu_launch_'+name,args,{token:teacher,expected}).then(x=>x.data);
const edge=(name,args,token=ANON_KEY,expected=200,customOrigin=origin)=>call('/functions/v1/huayu-'+name,args,{token,expected,customOrigin}).then(x=>x.data);
const sql=(statement,expected=true)=>{
 const result=spawnSync('psql',['-d',DB_URL,'-v','ON_ERROR_STOP=1','-qAt','-c',statement],{encoding:'utf8',stdio:'pipe'});
 assert.equal(result.status===0,expected,'fixture-local SQL invariant');
 return result.stdout;
};
async function teacher(label){
 const password=randomBytes(30).toString('hex'),email='r94-ci-'+label+'-'+hex().slice(0,12)+'@example.test';
 const user=(await call('/auth/v1/admin/users',{email,password,email_confirm:true},{apiKey:SERVICE_ROLE_KEY,token:SERVICE_ROLE_KEY})).data;
 const id=safeUUID(user.id);
 sql(`insert into huayu_suite.fixture_teachers values('${id}');`);
 const signin=(await call('/auth/v1/token?grant_type=password',{email,password})).data;
 assert.equal(signin.user.id,id);
 assert.match(signin.access_token,/^[\w-]+\.[\w-]+\.[\w-]+$/);
 return {id,token:signin.access_token};
}
const t=await teacher('owner'),foreign=await teacher('other');
const A=randomUUID(),B=randomUUID(),F=randomUUID();
sql(`insert into huayu_launch.history_classes values ('${A}','${t.id}','Isolated A'),('${B}','${t.id}','Isolated B'),('${F}','${foreign.id}','Foreign');`);
assert.equal((await rpc('class_seat_manage',{p_action:'issue',p_class:A},t.token)).reason,'roster_required');
await rpc('class_seat_manage',{p_action:'issue',p_class:A},foreign.token,'denied');
for(let i=1;i<=26;i++){
 const created=await edge('fixed-accounts',{action:'create_seat',class:A,seat:String(i),size:26},t.token);
 assert.equal(created.created,true,'real Auth created and roster committed');
 assert.equal(created.seat,String(i));
 assert(!('password' in created)&&!('code' in created),'seat-only creation must not deliver credentials');
}
assert.deepEqual(await edge('fixed-accounts',{action:'create_seat',class:A,seat:'1',size:26},t.token),{existing:true});
const roster=(await rpc('fixed_roster',{p_class:A,p_action:'list'},t.token)).rows;
assert.equal(roster.length,26);assert.deepEqual(roster.map(x=>x.seat),Array.from({length:26},(_,i)=>String(i+1)));
assert.equal(Number(sql("select count(*) from huayu_launch.learners;").trim()),26);
const map=await rpc('fixed_roster',{p_class:B,p_action:'map',p_seat:'1',p_code:roster[0].code},t.token);assert.equal(map.ok,true);
const portal=await rpc('class_seat_manage',{p_action:'issue',p_class:A},t.token), portalB=await rpc('class_seat_manage',{p_action:'issue',p_class:B},t.token);
assert.match(portal.token,/^[a-f0-9]{64}$/);assert.notEqual(portal.token,portalB.token);
assert.deepEqual(await rpc('class_seat_manage',{p_action:'issue',p_class:A},t.token),portal);
console.log('PASS actual Auth: 26 distinct roster accounts, idempotent repeat, cross-teacher denied, shared class invitations');

const data={title:'Synthetic lesson',level:'A2',sourceChecked:true,source:'This is synthetic test material. '.repeat(5),goals:['Read an example']};
const study=await rpc('snapshot',{p_request:randomUUID(),p_kind:'study',p_data:{...data,study:[{prompt:'Choose a response',hint:'Think',example:'Example'}]}},t.token);
const exam=await rpc('snapshot',{p_request:randomUUID(),p_kind:'exam',p_data:{...data,exam:[{type:'reading',prompt:'Pick correct',options:['Correct','Wrong'],answer:0,reason:'TEACHER_ANSWER_REASON'}]}},t.token);
const pub=async(unit,kind,cl)=>rpc('publish_class',{p_class:cl,p_unit:unit,p_kind:kind},t.token);
const s=await pub(study.id,'study',A),e=await pub(exam.id,'exam',A),cross=await pub(study.id,'study',B);
assert.equal((await pub(study.id,'study',A)).id,s.id);
assert.notEqual(s.id,cross.id);
await rpc('publish_class',{p_class:A,p_unit:study.id,p_kind:'exam'},t.token,'denied');

const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lp0AAAAASUVORK5CYII=','base64');
async function image(){
 const id=randomUUID(),path=`${t.id}/${id}.png`;
 await call('/storage/v1/object/huayu-slide-scenes/'+path,pixel,{token:t.token,binary:true,mime:'image/png'});
 const result=await rpc('slide_image_asset',{p_action:'register',p_id:id,p_path:path},t.token);assert.equal(result.id,id);
 return {id,path};
}
const imageA=await image(),imageB=await image();
const deckData=image=>({...data,slides:[{title:'Shared slide',imageId:image.id,sceneRequired:true,teacherNotes:'PRIVATE_TEACHER_NOTES',body:'PRIVATE_BODY',questions:[{prompt:'Where?',answer:'PRIVATE_ANSWER'}]}]});
const deck=await rpc('deck_snapshot',{p_request:randomUUID(),p_data:deckData(imageA)},t.token);
const deckB=await rpc('deck_snapshot',{p_request:randomUUID(),p_data:deckData(imageB)},t.token);
assert.equal(deck.kind,'slides');assert.equal(deckB.kind,'slides');
const share=await rpc('deck_share_manage',{p_action:'issue',p_unit:deck.id,p_class:A},t.token),shareB=await rpc('deck_share_manage',{p_action:'issue',p_unit:deckB.id,p_class:B},t.token);
const dev=hex(),dev2=hex(),devReset=hex();
async function login(token,seat,device,expected=200){
 const d=await edge('class-seat',{action:'login',token,seat,device},ANON_KEY,expected);
 if(expected===200){assert.equal(d.ok,true);assert.equal(d.seat,String(Number(seat)));assert.match(d.session,/^[\w-]+\.[\w-]+$/);assert(!('access_token'in d)&&!('refresh_token'in d));}
 return d;
}
const a=await login(portal.token,'01',dev),b=await login(portal.token,'2',dev2);
assert.notEqual(a.student,b.student);assert.equal(a.classId,A);
await login(portal.token,'1',hex(),403);await login(portal.token,'2',dev,403);
await login(portal.token,'00',hex(),400);
await login(portal.token,'99',hex(),403);
await edge('class-seat',{action:'login',token:portal.token,seat:'3',device:hex()},ANON_KEY,403,'https://foreign.example.test');
const proxy=(session,device,name,data={},expected=200)=>edge('class-seat',{action:'rpc',session:session.session,device,rpc:name,data},ANON_KEY,expected);
const media=(session,device,path,expected=200)=>call('/functions/v1/huayu-class-seat',{action:'media',session:session.session,device,bucket:'huayu-slide-scenes',path},{expected}).then(x=>x);
const home=await proxy(a,dev,'course_home');
assert.deepEqual(home.items.map(x=>x.link).sort(),[s.id,e.id].sort());
assert(!/token|TEACHER_ANSWER_REASON/.test(JSON.stringify(home)));
await proxy(a,dev,'course_open',{p_link:cross.id},'denied');
await proxy(a,dev,'class_seat_deck',{p_share:shareB.id},'denied');
assert.deepEqual((await proxy(a,dev,'class_seat_decks')).items.map(x=>x.id),[share.id]);
const dt=await proxy(a,dev,'class_seat_deck',{p_share:share.id});assert.equal(dt.token,share.token);
const shared=await proxy(a,dev,'classroom_question',{p_action:'read',p_token:dt.token});
assert.equal(shared.slides[0].imageId,imageA.id);assert(!JSON.stringify(shared).includes('PRIVATE_'));
const object=await call('/functions/v1/huayu-class-seat',{action:'media',session:a.session,device:dev,bucket:'huayu-slide-scenes',path:imageA.path},{responseBytes:true});
assert.match(object.type,/image\/png/);assert.deepEqual(object.bytes,pixel,'actual Storage bytes match uploaded PNG');
await media(a,dev,imageB.path,'denied');
await call('/storage/v1/object/authenticated/huayu-slide-scenes/'+imageA.path,undefined,{method:'GET',expected:'denied'});
await proxy(a,dev,'fixed_roster',{p_class:A,p_action:'list'},403);
await proxy(a,dev2,'course_home',{},401);
await proxy({...a,session:a.session.slice(0,18)+(a.session[18]==='A'?'B':'A')+a.session.slice(19)},dev,'course_home',{},401);
console.log('PASS real Edge magic-link session, class roster scope, opaque credential, read-only actual Storage, immutable slide share, teacher notes hidden');

const so=await proxy(a,dev,'course_open',{p_link:s.id}),eo=await proxy(a,dev,'course_open',{p_link:e.id});
assert.equal((await proxy(a,dev,'open',{p_token:so.token})).kind,'study');
const examView=await proxy(a,dev,'open',{p_token:eo.token});assert.equal(examView.kind,'exam');assert(!/TEACHER_ANSWER_REASON|"answer":/.test(JSON.stringify(examView)));
// Inaccessible legacy open returns null.
assert.equal(await proxy(a,dev,'open',{p_token:cross.token}),null);
const started=await proxy(a,dev,'attempts',{p_action:'start',p_token:so.token});assert.equal(started.current.done,false);
const sd=await proxy(a,dev,'attempt_progress',{p_token:so.token,p_work:started.current.id,p_step:1,p_done:true});assert.equal(sd.done,true);
const es=await proxy(a,dev,'attempts',{p_action:'start',p_token:eo.token});
const ed=await proxy(a,dev,'attempt_progress',{p_token:eo.token,p_work:es.current.id,p_step:1,p_done:true,p_answers:{'0':0},p_voice:{}});assert.equal(ed.done,true);assert.equal(ed.score,1);assert.equal(ed.total,1);
await proxy(b,dev2,'attempts',{p_action:'result',p_token:eo.token,p_work:es.current.id},'denied');
assert.equal((await proxy(b,dev2,'course_home')).items.find(x=>x.link===s.id).attempts,0);
const after=await proxy(a,dev,'course_home');assert.equal(after.items.find(x=>x.link===s.id).progress,'done');assert.equal(after.items.find(x=>x.link===e.id).completedAttempts,1);
assert.equal(Number(sql(`select count(*) from huayu_launch.work where student='${safeUUID(a.student)}' and done;`).trim()),2);
const renewal=await login(portal.token,'1',dev);
await proxy(a,dev,'course_home',{},403);
assert.equal(renewal.student,a.student);
await rpc('class_seat_manage',{p_action:'reset',p_class:A,p_seat:'1'},t.token);
await proxy(renewal,dev,'course_home',{},403);
const recovered=await login(portal.token,'1',devReset);assert.equal((await proxy(recovered,devReset,'course_home')).items.find(x=>x.link===e.id).progress,'done');
const classB=await login(portalB.token,'1',devReset);assert.equal((await proxy(classB,devReset,'course_home')).items[0].link,cross.id);
await proxy(classB,devReset,'class_seat_deck',{p_share:share.id},'denied');
sql(`update huayu_launch.learners set enabled=false where id='${safeUUID(b.student)}';`);
await proxy(b,dev2,'course_home',{},403);
await login(portal.token,'2',hex(),403);
await rpc('class_seat_manage',{p_action:'close',p_class:A},t.token);
await proxy(recovered,devReset,'course_home',{},403);
await login(portal.token,'1',devReset,403);
console.log('PASS actual DB study and exam completion/history, reset/renewal invalidates prior session, disabled account and closed class denied');
