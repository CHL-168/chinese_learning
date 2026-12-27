/* Run from a candidate checkout; intercepted API, no production writes.
 * Verify direct-entry/reopen and changed pacing cannot generate without confirmation.
 */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../launch.html'),'utf8');
const vendor=fs.readFileSync(path.join(__dirname,'../vendor/pinyin-pro-3.29.5.js'),'utf8');
const index=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/tbcl-2026-index.json'),'utf8'));
const app='https://dec23-pacing.test/launch.html';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const source='【篇章】\n因為新橋正在整修，居民必須改走另一條路。工作人員提醒大家注意安全。\n---\n【詞彙】\n詞語 | 拼音 | 釋義\n整修 | zhěngxiū | renovation\n居民 | jūmín | residents\n提醒 | tíxǐng | remind\n---\n【語法點】\n(一) 因為……所以……';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:850}}),requests=[],dialogs=[],errors=[];
  let draft=null,revision=0;const draftId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',async d=>{dialogs.push(d.message());await d.dismiss();});
  await page.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url()),op=u.pathname.split('/').at(-1);
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
   if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
   if(op==='pinyin-pro-3.29.5.js')return r.fulfill({body:vendor,contentType:'text/javascript'});
   if(op==='tbcl-2026-index.json')return r.fulfill({json:index,headers:cors});
   if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
   let json={ok:true,items:[]};
   if(op==='token')json={access_token:'fixture',user:{id:'teacher-fixture'}};
   if(op.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
   if(op.endsWith('_history'))json={classes:[],assignments:[],work:[]};
   if(op.endsWith('_snapshot_list'))json=[];
   if(op.endsWith('_prep_drafts')){
    const x=q.postDataJSON();
    if(x.p_action==='save'){assert.equal(x.p_id,revision?draftId:null);assert.equal(x.p_revision,revision||null);draft=structuredClone(x.p_data);json={id:draftId,revision:++revision};}
    else if(x.p_action==='read'){assert.equal(x.p_id,draftId);json={id:draftId,revision,snapshot:structuredClone(draft)};}
    else json={items:[]};
   }
   if(op==='huayu-teaching-draft'){
    requests.push(q.postDataJSON());
    return r.fulfill({status:429,headers:cors,json:{code:'teacher_limit',error:'fixture interruption'}});
   }
   return r.fulfill({json,headers:cors});
  });
  await page.goto(app);await page.locator('#who').fill('fixture@example.test');await page.locator('#pass').fill('fixture');
  await page.locator('#form button').click();await page.locator('#prep-steps').waitFor({state:'attached'});
  await page.evaluate(source=>{
    const goals=['能讀懂公告','能向他人說明原因','能提醒別人注意'];
    unit={...unit,title:'新橋整修｜原創測試',source,sourceChecked:true,tbcl:'4',level:'B1',goals,minutes:45,goal:goals[0],method:'溝通型',slides:[],study:[],exam:[]};
    planOK=true;syncHeader(true);sourceReview.checked=sourceReview.parts.map(()=>true);approveTBCL(true);renderItems();showStage('materials');prepShow(4,false);
  },source);
  await page.locator('#generate').click();await page.waitForTimeout(250);
  assert.equal(requests.length,0,'cancelled plan confirmation must not generate');assert.equal(revision,0,'cancelled plan must not write a private draft checkpoint');
  assert.match(dialogs.at(-1)||'',/確認本課的教學內容架構/);
  // Real visible next-step control confirms the teacher-reviewed plan.
  await page.evaluate(()=>prepShow(3,false));
  const next=page.locator('#prep-step-3 [data-prep-next="4"]');
  await next.waitFor({state:'visible'});
  assert.equal(await page.locator('#minutes').isVisible(),false);
  assert.equal(await page.locator('#prep-step-3 input[type=number]').count(),0);
  assert.doesNotMatch(await page.locator('#prep-step-3').innerText(),/分鐘|第 \d+ 堂/);
  assert.doesNotMatch(dialogs.at(-1)||'',/分鐘|第 \d+ 堂/);
  await next.click();
  await page.locator('#generate').click();
  await page.waitForFunction(()=>!busy&&document.querySelector('#slide-feedback')?.textContent.includes('未完成'));
  assert.equal(requests.length,1,'confirmed plan reached generation request exactly once');assert.equal(revision,1,'confirmed plan first persisted a private draft revision');assert.equal(draft.unit.title,'新橋整修｜原創測試');
  await page.waitForFunction(()=>document.querySelector('[data-generation-module=lex]').dataset.generationState==='repair');
  assert.match(await page.locator('#slide-stage-status-lex').innerText(),/待補修/);assert.equal(revision,1,'the local quota-repair notice does not create a redundant private draft revision');
  assert.equal(requests[0].method,'溝通型');
  assert.equal(requests[0].minutes,10,'legacy per-request value is independent of stored teaching minutes');
  assert.equal(requests[0].phase.id,'ppp-lex');
  assert.equal(requests[0].phase.slots.reduce((n,x)=>n+x.minutes,0),requests[0].phase.minutes);
  // Changing method makes earlier confirmation stale; direct stage entry must ask again.
  await page.evaluate(()=>prepShow(3,false));
  await page.locator('#method').selectOption('構式型');
  await page.evaluate(()=>prepShow(4,false));
  const old=dialogs.length;
  await page.locator('#generate').click();await page.waitForTimeout(250);
  assert.equal(requests.length,1);assert.equal(revision,1,'dismissing changed plan must not save another revision');
  assert.equal(dialogs.length,old+1);
  assert.match(dialogs.at(-1)||'',/確認本課的教學內容架構.*構式型/);
  assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>unit.slides.length),0,'interrupted mock generation must not replace slides');
  console.log('PASS actual teacher actions: dismiss confirmation prevents generation, review next-step permits one call, changed method requires approval again; simulated 429 preserves original slides.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
