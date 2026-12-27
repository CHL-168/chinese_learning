// Real browser, isolated fixture: same-tab lease, private draft conflict,
// delayed readback after source/account changes, no approved writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8'),url='https://prep-batch.test/',id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',teacher='11111111-1111-4111-8111-111111111111';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 let snapshot=null,revision=0,saveCalls=0,readCalls=0,mode='',blockedRead,signalRead;
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
 await page.route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url()),op=u.pathname.split('/').at(-1).replace('huayu_launch_','');
  if(u.href===url)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  const p=q.postDataJSON()||{};let json={ok:true};
  if(op==='token')json={access_token:'fixture',user:{id:teacher}};
  if(op==='dashboard')json={allowed:true,units:[],links:[],learners:[],work:[]};
  if(op==='history')json={classes:[],assignments:[],work:[]};
  if(op==='prep_drafts'&&p.p_action==='save'){
   saveCalls++;if(['403','409'].includes(mode))return r.fulfill({headers,status:Number(mode),json:{code:mode==='409'?'40001':'42501',message:'fixture rejected'}});
   assert.equal(p.p_id,revision?id:null);assert.equal(p.p_revision,revision||null);snapshot=structuredClone(p.p_data);json={id,revision:++revision};
  }else if(op==='prep_drafts'&&p.p_action==='read'){
   readCalls++;if(mode==='delay'){signalRead();await new Promise(resolve=>blockedRead=resolve);}
   json={id,revision,snapshot:mode==='mismatch'?{...snapshot,step:999}:snapshot};
  }else if(op==='prep_drafts')json={items:[]};
  else if(op==='snapshot_list')json=[];
  else if(op==='save')throw Error('No approved writes');
  return r.fulfill({headers,json});
 });
 await page.goto(url);await page.locator('#who').fill('teacher@example.test');await page.locator('#pass').fill('fixture');await page.locator('#form button').click();await page.waitForSelector('#prep-steps',{state:'attached'});
 await page.evaluate(()=>{unit.title='測試教材';unit.source='原核對文本。';unit.study=[{prompt:'請說明文本。',material:{},options:[],media:{enabled:false}}];syncHeader();showStage('study');window.testLease=beginPrepBatch(unit,'study');window.testRun={auth:prepUserKey,lease:testLease,durable:false,storageIssue:''};});
 assert.equal(await page.evaluate(()=>prepBatchLive(testLease)),true);
 assert.equal(await page.evaluate(()=>beginPrepBatch(unit,'scene')),null);
 assert.equal(await page.evaluate(async()=>{let invoked=false;await work('寫入競爭',()=>{invoked=true});return invoked;}),false);
 assert.equal(await page.evaluate(async()=>{let invoked=false;await work('純預覽',()=>{invoked=true},{readOnly:true});return invoked;}),true);
 assert.equal(await page.evaluate(()=>checkpointFullStudyBatch(unit,testRun,{markReview:false})),true);
 assert.equal(saveCalls,1);assert.equal(readCalls,1);
 assert.equal(await page.evaluate(()=>prepBatchLive(testLease)),true);
 // Keep the actual teacher DOM, busy flag and lease intact during all read-only
 // preview interactions, including a pending checkpoint; no fake clearance.
 await page.evaluate(()=>{unit.exam=[{type:'reading',prompt:'他在哪裡？',stimulus:'他在圖書館。',options:['圖書館','學校'],answer:0,reason:'原文。'}];busy=true;refreshTeacherJob();});
 await page.locator('#teacher-generation-status').waitFor({state:'visible'});
 assert.equal(await page.locator('#study-generate').isDisabled(),true);
 const frame=page.frameLocator('#teacher-concurrent-preview iframe');
 await page.locator('#teacher-generation-preview-study').click();
 await frame.locator('#teacher-preview-exit').waitFor();
 assert.equal(await page.evaluate(()=>!!$('source')&&!!$('reviewed')&&!studyAudioTeacherPreview&&prepBatchLive(testLease)&&busy),true,'teacher DOM, write lock and lease must survive preview');
 assert.equal(await page.evaluate(()=>checkpointFullStudyBatch(unit,testRun,{markReview:false})),true,'parent checkpoints continue while student frame is open');
 const prior=saveCalls;await frame.locator('#teacher-preview-exit').click();
 await page.locator('#teacher-concurrent-preview').waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>prepBatchLive(testLease)&&busy),true);
 await page.locator('#teacher-generation-preview-exam').click();
 await frame.locator('#exam-preview-question').waitFor();
 assert.equal(await frame.locator('#app h2').innerText(),'他在哪裡？');
 assert.equal(saveCalls,prior,'preview must not save or submit anything');
 await frame.locator('#teacher-preview-exit').click();await page.locator('#teacher-concurrent-preview').waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>prepBatchLive(testLease)&&busy),true);
 await page.evaluate(()=>{busy=false;});
 // Source edits and logout both invalidate a lease; a stale finally cannot
 // release a later lease, while a pending RPC blocks even another identity.
 const pauseRead=async(action)=>{
  mode='delay';const entered=new Promise(resolve=>signalRead=resolve);
  const call=page.evaluate(()=>checkpointFullStudyBatch(unit,testRun,{markReview:false}));await entered;
  await page.evaluate(action);assert.equal(await page.evaluate(()=>beginPrepBatch(unit,'scene')),null);
  blockedRead();assert.equal(await call,false);mode='';
 };
 await pauseRead(()=>{$('source').value+=' 已改。';});
 assert.equal(await page.evaluate(()=>testRun.durable),false);
 await page.evaluate(()=>{endPrepBatch(testLease);$('source').value=unit.source;window.testLease=beginPrepBatch(unit,'study');window.testRun={auth:prepUserKey,lease:testLease,durable:false,storageIssue:''};});
 await pauseRead(()=>{resetPrepBatch();prepUserKey+=':other-account';});
 assert.equal(await page.evaluate(()=>testRun.durable),false);
 await page.evaluate(()=>{const old=testLease;prepUserKey=old.auth;window.testLease=beginPrepBatch(unit,'study');endPrepBatch(old);window.testRun={auth:prepUserKey,lease:testLease,durable:false,storageIssue:''};});
 assert.equal(await page.evaluate(()=>prepBatchLive(testLease)),true);
 // Failure is sticky: no further writes even if transport recovers, until
 // user starts a new run after explicitly reconciling their current draft.
 for(const failure of ['403','409','mismatch']){
  mode=failure;assert.equal(await page.evaluate(()=>checkpointFullStudyBatch(unit,testRun,{markReview:false})),false);
  const count=saveCalls;mode='';assert.equal(await page.evaluate(()=>checkpointFullStudyBatch(unit,testRun,{markReview:false})),false);assert.equal(saveCalls,count);
  await page.evaluate(()=>{endPrepBatch(testLease);window.testLease=beginPrepBatch(unit,'study');window.testRun={auth:prepUserKey,lease:testLease,durable:false,storageIssue:''};});
 }
 const before=saveCalls;await page.evaluate(()=>{unit.largeFixture='x'.repeat(12000001)});
 assert.equal(await page.evaluate(()=>checkpointFullStudyBatch(unit,testRun,{markReview:false})),false);assert.equal(saveCalls,before);
 await page.evaluate(()=>{delete unit.largeFixture;endPrepBatch(testLease);});
 assert.deepEqual(errors,[]);console.log('PASS private snapshot lease: mutual exclusion, pure preview, verified CAS proof, delayed source/account invalidation, sticky 403/409/mismatch/size failures, no approved writes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
