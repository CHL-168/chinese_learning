const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../launch.html'),'utf8');
const functions=html.slice(html.indexOf('const PRIVATE_ACTIVITY_DRAFT_MAX_BYTES'),html.indexOf('async function savePaperWorking'));
const writes=[],remote=new Map();let seatAllowed=true,leaseLive=true,networkError=null,timeout=null;const events=[];
const context={TextEncoder,AbortSignal:{timeout:ms=>{timeout=ms;return {fixture:true}}},Error,seatGuard:async()=>{events.push("seat");if(!seatAllowed)throw Error("seat denied")},prepBatchLive:()=>{events.push("lease");return leaseLive},req:async(path,body,auth,signal)=>{
 events.push("request");assert.equal(auth,true);assert.equal(signal.fixture,true);if(networkError)throw networkError;
 if(body.p_action==='save'){writes.push(path);remote.set(path,JSON.stringify(body));return {ok:true,rev:1}}
 return JSON.parse(remote.get(path));
}};
vm.createContext(context);vm.runInContext(functions+'\nthis.check=assertPrivateActivityDraftSize;this.rpc=privateActivityDraftRPC;',context);
const voiceId='11111111-1111-4111-8111-111111111111',imageId='22222222-2222-4222-8222-222222222222';
const study=[{prompt:'臺'.repeat(6_650_000),imageId,media:{playlistIds:[voiceId]}}];
const assessment={band:'B',paper:'full',items:Array.from({length:50},(_,i)=>({prompt:'頁'.repeat(132_900),type:'listening',voiceId,imageId,id:i}))};
(async()=>{
 const bytes=value=>Buffer.byteLength(JSON.stringify(value),'utf8');
 for(const x of [study,assessment]){assert.ok(bytes(x)>19_900_000);assert.ok(bytes(x)<20_000_000);context.check(x,'私人草稿');assert.doesNotMatch(JSON.stringify(x),/data:(?:image|audio)/);}
 for(const [rpc,body] of [['study_draft',{p_items:study}],['exam_paper_draft',{p_data:assessment}]]){
   assert.equal((await context.rpc(rpc,{p_action:'save',...body})).rev,1);
   const read=await context.rpc(rpc,{p_action:'load'});assert.equal(bytes(read),bytes({p_action:'save',...body}));
 }
 const exact='x'.repeat(19_999_998);
 assert.equal(bytes(exact),20_000_000);context.check(exact,'私人草稿');assert.throws(()=>context.check(exact+'x','私人草稿'),/20 MB/);
 assert.throws(()=>context.check('臺'.repeat(6_666_667),'私人草稿'),/20 MB/);
 assert.equal(timeout,85000);
 const before=writes.length;
 events.length=0;seatAllowed=false;await assert.rejects(context.rpc("study_draft",{p_action:"save"},{lease:{}}),/seat denied/);assert.deepEqual(events,["seat"]);seatAllowed=true;
 events.length=0;leaseLive=false;await assert.rejects(context.rpc("study_draft",{p_action:"save"},{lease:{}}),/未送出私人草稿/);assert.deepEqual(events,["seat","lease"]);leaseLive=true;
 events.length=0;await context.rpc("study_draft",{p_action:"load"},{lease:{}});assert.deepEqual(events,["seat","lease","request"]);
 networkError=Object.assign(Error("fixture oversized"),{status:413});await assert.rejects(context.rpc("study_draft",{p_action:"save"}),/已存版本皆未更動/);networkError=null;assert.equal(writes.length,before);
 assert.ok(html.includes('>12000000'));
 assert.ok(html.includes('>1850000'));
 assert.deepEqual(writes,['/rest/v1/rpc/huayu_launch_study_draft','/rest/v1/rpc/huayu_launch_exam_paper_draft']);
 console.log('PASS: independent ~20 MB study and 50-item exam save/reopen with immutable references; exact UTF-8 boundary, existing prep and approval caps unchanged');
})().catch(e=>{console.error(e);process.exitCode=1;});
