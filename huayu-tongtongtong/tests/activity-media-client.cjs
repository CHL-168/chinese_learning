// Isolated client test. Only synthetic credentials, paths and media; no live network.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto').webcrypto;
const page=fs.readFileSync(require('node:path').join(__dirname,'../launch.html'),'utf8');
const js=page.slice(page.indexOf('// Teacher-authored study/assessment assets only'),page.indexOf('async function readSlideAsset(id,share='));
let calls=[],objects=new Map(),registered=new Map(),responseDamage=false,statusOK=true,actor='teacher';
const owner='b28a7502-ff6b-4ce6-931c-114353cbc052',student='cfe13f7e-d15e-4da3-a893-a9394b760f88';
const fakeAudio='data:audio/x-wav;base64,'+Buffer.concat([Buffer.from('RIFF0000WAVE'),Buffer.alloc(32)]).toString('base64');
const fakeWebM='data:audio/webm;base64,'+Buffer.concat([Buffer.from([26,69,223,163]),Buffer.alloc(24)]).toString('base64');
const context={Blob,AbortSignal,crypto,atob,Object,Error,Map,Set,Uint8Array,SLIDE_IMAGE_BUCKET:'huayu-slide-scenes',
 P:'https://fixture.test',K:'fixture',jwt:'teacher-access',seatSession:false,seatBearer:'learner-access',
 // The full page initializes this separately; the isolated slice must model
 // both the ordinary (null) and class-seat (opaque, proxy-only) runtime.
 classSeatSession:null,teacherFrameRead:null,
 classSeatProxy:async (action,data)=>{
  calls.push({proxy:action,data});assert.equal(action,'media');
  const blob=objects.get(data.path);if(!blob)return {ok:false,status:403};
  return {ok:true,headers:{get:()=>blob.type},blob:async()=>blob};
 },
 slideAssetOwner:owner,prepUserKey:'teacher:fixture',A:x=>Array.isArray(x)?x:[],
 slideAssetId:x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x)?x:'',
 slideAssetData:async b=>'data:'+b.type+';base64,'+Buffer.from(await b.arrayBuffer()).toString('base64'),
 verifySlideAsset:async b=>'data:'+b.type+';base64,'+Buffer.from(await b.arrayBuffer()).toString('base64'),
 seatGuard:async()=>{},
 api:async (n,a)=>{
   calls.push({n,a});
   if(n==='activity_media_storage_status')return {ok:statusOK,bucket:'huayu-activity-media',maxAssetBytes:1048576};
   if(a.p_action==='register'){registered.set(a.p_id,a.p_path);return {ok:true,id:a.p_id,path:a.p_path};}
   const ids=a.p_ids||[...registered.keys()];
   return {ok:true,assets:ids.flatMap(id=>registered.has(id)?[{id,path:registered.get(id)}]:[])};
 },
 fetch:async (url,opts)=>{
  calls.push({url,opts});
  const path=url.split(/huayu-(?:activity-media|slide-scenes)\//)[1];
  if(opts.method==='POST'){objects.set(path,opts.body);return {ok:true}}
  const blob=objects.get(path);
  if(!blob)return {ok:false,status:404};
  const damaged=()=>new Blob([Buffer.from('RIFF0000WAVE'),Buffer.alloc(32,1)],{type:blob.type});
  return {ok:true,headers:{get:()=>blob.type},blob:async()=>responseDamage?damaged():blob};
 }
};
vm.createContext(context);
vm.runInContext(js+'\nthis.testApi={storeActivityMedia,readActivityMedia,activityMediaPath,activityAssetSource,activityMediaTransfer};',context);
const {storeActivityMedia:store,readActivityMedia:read,activityMediaPath:path,activityMediaTransfer:transfer}=context.testApi;
(async()=>{
 const id=await store(fakeAudio,{scope:'study'});
 const saved=registered.get(id);
 assert.equal(saved,owner+'/'+id+'.wav');assert.equal(path(saved,id).mime,'audio/wav');
 const post=calls.find(x=>x.opts?.method==='POST');
 assert.equal(post.opts.headers['x-upsert'],'false'); assert.equal(post.opts.headers.Authorization,'Bearer teacher-access');
 assert.equal(await read(id),'data:audio/wav;base64,'+fakeAudio.split(',')[1]);
 assert.equal(path('https://public.test/'+saved,id),null);
 await assert.rejects(()=>read(id,{asset:{id,path:owner+'/../'+id+'.wav'}}),/媒體路徑/);
 const slideId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',slidePath=owner+'/'+slideId+'.png';
 const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==','base64');
 objects.set(slidePath,new Blob([image],{type:'image/png'}));
 assert.equal(await read(slideId,{asset:{id:slideId,path:slidePath,bucket:'huayu-slide-scenes'}}),'data:image/png;base64,'+image.toString('base64'));
 assert.match(calls.at(-1).url,/authenticated\/huayu-slide-scenes\//);
 const beforeInvalid=calls.length;
 await assert.rejects(()=>read(slideId,{asset:{id:slideId,path:slidePath,bucket:'unknown-bucket'}}),/用途無法驗證/);
 await assert.rejects(()=>read(id,{asset:{id,path:saved,bucket:'huayu-slide-scenes'}}),/用途無法驗證/);
 assert.equal(calls.length,beforeInvalid,'invalid bucket or alias mime must not make network calls');
 const b=await store(fakeWebM,{scope:'exam'});assert.ok(registered.get(b).endsWith('.webm'));
 context.seatSession=true;context.slideAssetOwner='';context.prepUserKey='';
 const out=await read(id,{scope:'exam',token:'fixture:invite',work:student,index:3});
 assert.ok(out.startsWith('data:audio/wav;'));
 assert.equal(calls.at(-2).a.p_action,'read_exam');assert.equal(calls.at(-2).a.p_index,3);
 assert.equal(calls.at(-1).opts.headers.Authorization,'Bearer learner-access');
 await read(id,{scope:'study',token:'fixture:study',line:4});assert.equal(calls.at(-2).a.p_line,4);
 await assert.rejects(()=>store(fakeAudio,{scope:'study'}),/教師/);
 // Class-seat is not a legacy seat bearer or teacher JWT. Actual runtime sets
 // a truthy local sentinel for existing UI guards, while media uses only its
 // opaque Edge proxy. Exercise both private buckets, including upload denial.
 context.seatSession=false;context.classSeatSession={session:'opaque-fixture'};context.jwt='class-seat';
 const proxyStart=calls.length;
 assert.equal(await read(id,{scope:'exam',token:'fixture:invite',work:student,index:3}),'data:audio/wav;base64,'+fakeAudio.split(',')[1]);
 assert.deepEqual(JSON.parse(JSON.stringify(calls.at(-1))),{proxy:'media',data:{bucket:'huayu-activity-media',path:saved}});
 assert.equal(await read(slideId,{asset:{id:slideId,path:slidePath,bucket:'huayu-slide-scenes'}}),'data:image/png;base64,'+image.toString('base64'));
 assert.deepEqual(JSON.parse(JSON.stringify(calls.at(-1))),{proxy:'media',data:{bucket:'huayu-slide-scenes',path:slidePath}});
 assert.equal(calls.slice(proxyStart).some(x=>x.url),false,'class-seat must not directly request private storage with an Auth token');
 const beforeSeatWrite=calls.length;await assert.rejects(()=>transfer(saved,id,'POST',{body:objects.get(saved)}),/學生不可寫入活動素材/);assert.equal(calls.length,beforeSeatWrite);
 context.classSeatSession=null;context.jwt='teacher-access';context.slideAssetOwner=owner;context.prepUserKey='teacher:fixture';
 responseDamage=true;const refsBefore=registered.size;await assert.rejects(()=>store(fakeAudio),/讀回與原檔不一致/);
 assert.equal(registered.size,refsBefore);
 await assert.rejects(()=>store('data:image/svg+xml;base64,PHN2Zz4='),/格式不支援/);
 assert.equal(actor,'teacher');
 console.log('PASS: immutable write + readback checksum; WAV/WebM; verified teacher and private learner reads; explicit scope; class-seat opaque proxy only; wrong path, format, damage and missing auth rejected');
})().catch(e=>{console.error(e);process.exitCode=1;});
