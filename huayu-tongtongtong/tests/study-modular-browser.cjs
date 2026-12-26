// Original, fully synthetic source; no private or published textbook.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {serveSiteAssets}=require('./fixture-site-assets.cjs');
const url='https://single-depth.test/launch.html',html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8');
const source='【生詞】\n詞語 | 拼音 | 釋義\n入口 | rùkǒu | entrance\n指示牌 | zhǐshìpái | sign\n車票 | chēpiào | ticket\n---\n【篇章】\n週六書市在公園舉辦。小青先在入口看指示牌。她到服務臺買車票。';
const words=['入口','指示牌','車票'],model=[{sp:'',zh:'小青先在入口看指示牌。'},{sp:'',zh:'她到服務臺買車票。'}];
const main=[{question:'小青先去哪裡？',answer:'她先到入口。'},{question:'她在哪裡看活動資訊？',answer:'她在入口看指示牌。'},{question:'她到服務臺做什麼？',answer:'她買車票，準備去市區。'}];
const taskZh='向同伴說明如何到入口看指示牌，再買車票。',taskEn='Explain to a partner how to find the entrance, read the sign, and buy a ticket.';
const wordsAid=[
 {w:'入口',py:'rùkǒu',tr:'entrance',meaning:'進入場所的地方',collocations:['展覽入口','入口附近']},
 {w:'指示牌',py:'zhǐshìpái',tr:'sign',meaning:'提醒方向或規定的牌子',collocations:['看指示牌','方向指示牌']},
 {w:'車票',py:'chēpiào',tr:'ticket',meaning:'搭車前取得的票',collocations:['買車票','單程車票']}
];
const checks=[
 {prompt:'小青在入口做什麼？',options:['看指示牌','買衣服','領書包'],correct:0,feedback:'她先在入口看指示牌。',wrongReasons:['','不是買衣服。','沒有領書包。'],targets:['入口','指示牌'],evidence:model[0].zh},
 {prompt:'她去服務臺買什麼？',options:['車票','食物','雨傘'],correct:0,feedback:'她到服務臺買車票。',wrongReasons:['','不是買食物。','不是買雨傘。'],targets:['車票'],evidence:model[1].zh}
];

(async()=>{
 const {generateStudyDraft}=await import('../supabase/functions/huayu-launch/study-draft-core.mjs');
 const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 const privateDraft=require('./fixture-prep-drafts.cjs')();
 const paid=[],allRequests=[],errors=[];let badWords=true,failSave='',badRead=false,failLastRead=false;
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
 const groupInput={source,words,model,main,taskZh,taskEn};
 async function pageLogin(){
  const context=await browser.newContext(),page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const u=route.request().url();if(u===url)return route.fulfill({body:html,contentType:'text/html'});
   if(await serveSiteAssets(route,url))return;
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
   if(u.includes('/auth/v1/token'))return route.fulfill({json:{access_token:'fixture'},headers});
   if(u.endsWith('_dashboard'))return route.fulfill({json:{allowed:true,units:[],links:[],learners:[],work:[]},headers});
   if(u.endsWith('_history'))return route.fulfill({json:{classes:[],assignments:[],work:[]},headers});
   if(u.endsWith('_class_links'))return route.fulfill({json:{links:[]},headers});
   if(u.endsWith('_snapshot_list'))return route.fulfill({json:[],headers});
   if(u.endsWith('_prep_drafts')){
    const request=route.request().postDataJSON();
    if(request.p_action==='save'&&failSave){const status=failSave==='conflict'?409:403,code=failSave==='conflict'?'40001':'42501';failSave='';return route.fulfill({status,json:{code,error:'fixture rejection'},headers});}
    const reply=privateDraft.respond(request);
    if(request.p_action==='read'&&badRead){badRead=false;reply.snapshot.unit.goal='讀回不一致';}
    return route.fulfill({json:reply,headers});
   }
   if(new URL(u).origin===new URL(url).origin){const p=path.join(__dirname,'..',new URL(u).pathname);if(fs.existsSync(p)&&fs.statSync(p).isFile())return route.fulfill({path:p});}
   return route.fulfill({json:{ok:true},headers});
  });
  await page.exposeFunction('modularMockEdge',async request=>{
   allRequests.push(request.studyBlock);
   return generateStudyDraft(request,async(_url,init)=>{
    const q=JSON.parse(init.body),input=JSON.parse(q.messages[1].content);paid.push(input.block);
    assert.deepEqual(q.response_format.json_schema.schema.required,['value']);
    let value;
    if(input.block==='practice'){assert.deepEqual(input.unitModel,model);assert.deepEqual(input.fixedMain,main);value={prompt:'請說明在書市找到服務臺的方式。',hint:'先找位置，再看方向。',example:'先看入口的指示牌，再到服務臺。',stimulus:'書市入口旁有指示牌及服務臺。',options:[],sourceEvidenceId:Object.keys(input.sourceAnchors)[0],material:{focus:'找出位置、方向和交通資訊。',parallelScene:'朋友到火車站準備去海邊。',parallelQA:[{question:'朋友想去海邊，要先準備什麼？',answer:'朋友要先買車票。'}]}};}
    else if(input.block==='words'){value=Object.fromEntries(wordsAid.map(({w,...rest},i)=>['w'+(i+1),rest]));if(badWords){badWords=false;delete value.w2;}}
    else if(input.block.startsWith('assessment-')){if(input.block==='assessment-3'&&failLastRead){failLastRead=false;badRead=true;}const target=input.assignedTargets[0],q=target==='車票'?checks[1]:checks[0],evidenceId=Object.keys(input.evidenceAnchors).find(k=>input.evidenceAnchors[k].includes(target));value={prompt:q.prompt,options:q.options,correct:q.correct,feedback:q.feedback,wrongReasons:q.wrongReasons,evidenceId};}
    else throw Error('Unexpected paid block '+input.block);
    return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({value})}}]})};
   },'mock-provider',{});
  });
  await page.goto(url);await page.locator('#who').fill('teacher@example.test');await page.locator('#pass').fill('fixture');await page.locator('#form button').click();await page.waitForSelector('#prep-steps',{state:'attached'});
  return {context,page};
 }
 async function setup(page,restore=false){
  await page.evaluate(async({source,words,model,main,taskZh,taskEn,restore})=>{
   const slides=[
    {title:'書市｜呈現',phase:'呈現',lines:model,lessonTiming:{phase:'情境詞彙｜呈現',coverageTargets:words}},
    {title:'書市｜練習',phase:'練習',questions:main.map(q=>({prompt:q.question,answer:q.answer})),lessonTiming:{phase:'情境詞彙｜練習',coverageTargets:words}},
    {title:'書市｜產出',phase:'產出',studentTask:taskZh,studentTaskEn:taskEn,lessonTiming:{phase:'情境詞彙｜產出',coverageTargets:words}}
   ];
   if(restore){
    const listed=await api('prep_drafts',{p_action:'list'}),r=await api('prep_drafts',{p_action:'read',p_id:listed.items[0].id});
    restorePrepSnapshot({...r.snapshot,durablePrep:{id:r.id,revision:r.revision}},{units:[],links:[],learners:[],work:[]});
   }else{
    unit={...unit,title:'原創書市',source,sourceChecked:true,level:'A2',tbcl:'3',goals:['能安排交通與辨識方向'],goal:'能安排交通與辨識方向',method:'溝通型',minutes:50,slides,study:[{studyCoverageId:'existing-other',prompt:'原成果',imageId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'}],exam:[]};
    planOK=true;syncHeader(true);sourceReview.checked=sourceReview.parts.map(()=>true);renderItems();
   }
   // Actual browser teacher group and private CAS checkpoint implementation.
   window.modularFixture=()=>{const d=unit,reader=studyAlignedReader(d),group={id:'vocabulary-1-original',kind:'vocabulary',title:'交通資訊',words,pattern:'',lineIndices:[],sourceLines:[],sourcePractice:[],source,slides:d.slides.map(slide=>({slide}))};
    const request={draftScope:'study',studyKind:group.kind,studyUnitDesign:true,studyDepth:1,studyPedagogy:true,studyTargets:words,studyUnitWords:words,studyProductionTargets:words,studyUnitModel:studyDepthModel(group,reader),studyFixedProduction:studyFixedProduction(group),studyFixedMain:main,studyMainScene:'書市入口旁有指示牌及服務臺。',source,level:'A2',tbcl:'3',goal:'能安排交通與辨識方向',approved:true};
    return {d,reader,group,request};
   };
   window.runModularFixture=async()=>{
    const {d,reader,group,request}=window.modularFixture(),run={auth:prepUserKey,storageIssue:'',durable:false};
    try{
     const r=await studyModularGroup(d,group,request,async b=>{const x=await window.modularMockEdge(b);if(x.status!==200)throw Error(x.body.detail);return x.body;},()=>checkpointFullStudyBatch(d,run),()=>{if(d!==unit||run.auth!==prepUserKey)throw Error('identity');},()=>{});
     const row=studyAlignedRow(r.draft.study[0],group),result=studyBuildUnit(group,row,reader,row.studyUnitAid,true);
     return {ok:true,issue:studyUnitIssue(result,group,reader),n:result.assessment.items.length,models:result.learning.modelLines.map(l=>l.zh),task:result.production.task,english:result.production.instructionEn,other:d.study.find(x=>x.studyCoverageId==='existing-other')?.imageId};
    }catch(e){return {ok:false,message:e.message,storageIssue:run.storageIssue,parts:Object.keys(d.studyDraftCheckpoint?.groups?.[group.id]?.parts||{})};}
   };
  },{...groupInput,restore});
 }
 try{
  let session=await pageLogin();await setup(session.page);
  const first=await session.page.evaluate(()=>runModularFixture());assert(!first.ok);assert.deepEqual(first.parts,['practice','production']);assert.deepEqual(paid,['practice','words']);assert.deepEqual(Object.keys(privateDraft.snapshot.unit.studyDraftCheckpoint.groups['vocabulary-1-original'].parts),['practice','production']);const rev=privateDraft.revision;
  await session.context.close();session=await pageLogin();await setup(session.page,true);
  failSave='conflict';const second=await session.page.evaluate(()=>runModularFixture());assert(!second.ok);assert(second.storageIssue);assert.equal(privateDraft.revision,rev);assert.deepEqual(paid,['practice','words']);assert.equal(allRequests.at(-1),'words');
  await session.context.close();session=await pageLogin();await setup(session.page,true);
  failSave='forbidden';const third=await session.page.evaluate(()=>runModularFixture());assert(!third.ok);assert(third.storageIssue);assert.equal(privateDraft.revision,rev);assert.deepEqual(paid,['practice','words']);assert.equal(allRequests.at(-1),'words');
  await session.context.close();session=await pageLogin();await setup(session.page,true);
  badRead=true;const fourth=await session.page.evaluate(()=>runModularFixture());assert(!fourth.ok);assert(fourth.storageIssue);assert.equal(privateDraft.revision,rev+1);assert.equal(allRequests.at(-1),'words');assert.deepEqual(Object.keys(privateDraft.snapshot.unit.studyDraftCheckpoint.groups['vocabulary-1-original'].parts),['practice','production']);
  await session.context.close();session=await pageLogin();await setup(session.page,true);
  // No paid block after a local oversize checkpoint; restore same acknowledged state.
  const before=paid.length,latest=privateDraft.revision,requestsAtCapacity=allRequests.length;
  await session.page.evaluate(()=>{unit.fixtureLarge='x'.repeat(12000010);});
  const oversized=await session.page.evaluate(()=>runModularFixture());assert(!oversized.ok);assert(oversized.storageIssue);assert.equal(paid.length,before);assert.equal(privateDraft.revision,latest);assert.equal(allRequests.length,requestsAtCapacity);
  await session.context.close();session=await pageLogin();await setup(session.page,true);
  // Last paid block returns a fully assembled draft, but a readback mismatch
  // must stop before consumer can apply it. All raw blocks are still in
  // the acknowledged private snapshot, so a fresh login only assembles.
  failLastRead=true;const finalUnconfirmed=await session.page.evaluate(()=>runModularFixture());assert(!finalUnconfirmed.ok);assert(finalUnconfirmed.storageIssue);assert.equal(allRequests.at(-1),'assessment-3');
  assert.equal(Object.keys(privateDraft.snapshot.unit.studyDraftCheckpoint.groups['vocabulary-1-original'].parts).length,6);
  assert(!allRequests.includes('plan')&&!allRequests.includes('production')&&!allRequests.includes('assemble'));
  const paidBeforeRestore=paid.length;
  await session.context.close();session=await pageLogin();await setup(session.page,true);
  const last=await session.page.evaluate(()=>runModularFixture());assert(last.ok,JSON.stringify(last));assert.equal(last.issue,'');assert.equal(last.n,3);assert.deepEqual(last.models,model.map(x=>x.zh));assert.equal(last.task,taskZh+'\n目標詞句：'+words.join('、'));assert.equal(last.english,taskEn+'\nTarget language: '+words.join('、'));assert.equal(last.other,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  assert.equal(paid.length,paidBeforeRestore);assert.equal(allRequests.at(-1),'assemble');
  assert.deepEqual(paid.slice(-3),['assessment-1','assessment-2','assessment-3']);
  assert.equal(paid.filter(x=>x==='practice').length,1);
  const audio=await session.page.evaluate(()=>{
   const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',row={prompt:'情境問題',example:'去學校。',material:{focus:'觀察',practice:'【情境問答】\n問：要去哪裡？\n答：去學校。\n問：怎麼去？\n答：搭車。',transfer:'【平行情境】\n情境：朋友今天要出門。\n問：朋友去哪裡？\n答：去公園。'},cycleVoice:{m0q:{base:'舊的不相符問題',voice:'female',playlistIds:[id]},m0a:{base:'去學校。',voice:'male',audioStatus:'ready',playlistIds:[id]}}};
   const d={...unit,study:[row]},task=studyAudioBatchItems(d).find(x=>x.kind==='cycle'&&x.label.endsWith('m0q'));
   task.prepare();const omitted=!Object.hasOwn(row.cycleVoice,'m0q'),oldReady=row.cycleVoice.m0a.playlistIds[0]===id;
   let rejected=false;try{task.apply([]);}catch{rejected=true;}
   task.apply([id]);return {omitted,oldReady,rejected,ready:row.cycleVoice.m0q.audioStatus==='ready'&&row.cycleVoice.m0q.playlistIds.length===1};
  });assert.deepEqual(audio,{omitted:true,oldReady:true,rejected:true,ready:true});
  const entry=await session.page.evaluate(async()=>{
   const d=unit,attempts=[],run={auth:prepUserKey,storageIssue:'',durable:false};delete d.studyDraftCheckpoint;
   const result=await generateAlignedStudy(d,async body=>{attempts.push(body.studyBlock||'legacy');if(body.studyBlock!=='practice'||body.studyBlockPiggyback!==true)throw Error('unexpected non-piggyback request');throw Error('fixture network disconnected');},()=>{},null,{useSlides:true,pedagogy:true});
   const reader=activeStudyReader(d),plan=studyAlignedPlan(d,reader,{useSlides:true,lessonUnits:true});
   const blocked=studyReviewedUnitsIssue(d,reader,d.study,studyAlignedPublic(plan,d.study));
   return {attempts,result,blocked,privateCheckpoint:!!d.studyDraftCheckpoint,publicCheckpoint:Object.hasOwn(slideGlossApprovalPayload(d),'studyDraftCheckpoint'),original:d.study.find(x=>x.studyCoverageId==='existing-other')?.imageId};
  });
  assert.deepEqual(entry.attempts,['practice']);assert(entry.result.issue&&entry.result.done<entry.result.total);assert(entry.blocked);assert(entry.privateCheckpoint);assert.equal(entry.publicCheckpoint,false);assert.equal(entry.original,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  assert.deepEqual(errors,[]);console.log('PASS modular actual teacher private CAS: new browser sessions restore same revision; content failure, 409, 403, readback mismatch, capacity stop next paid block; approved original and media preserved.');
  await session.context.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
