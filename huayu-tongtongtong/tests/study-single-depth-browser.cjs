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
 try{
  const page=await browser.newPage(),external=[],errors=[];let calls=0;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const u=route.request().url();if(u===url)return route.fulfill({body:html,contentType:'text/html'});
   if(await serveSiteAssets(route,url))return;
   if(new URL(u).origin===new URL(url).origin){const p=path.join(__dirname,'..',new URL(u).pathname);if(fs.existsSync(p)&&fs.statSync(p).isFile())return route.fulfill({path:p});}
   external.push(u);return route.abort();
  });
  await page.exposeFunction('mockDepthEdge',async request=>generateStudyDraft(request,async(_url,init)=>{
   calls++;const req=JSON.parse(init.body),input=JSON.parse(req.messages[1].content),schema=req.response_format.json_schema.schema;
   assert.deepEqual(schema.required,['studyUnit']);assert.equal(schema.properties.study,undefined);assert.equal(schema.properties.studyUnit.properties.studyUnitAid.properties.modelLines,undefined);assert.deepEqual(input.unitModel,model);
   assert.deepEqual(input.fixedMain,main);assert.deepEqual(input.fixedProduction,{taskZh,instructionEn:taskEn});
   const one={prompt:'請說明在書市找到服務臺的方式。',hint:'先找位置，再看方向。',example:'先看入口的指示牌，再到服務臺。',stimulus:'書市入口旁有指示牌及服務臺。',options:[],sourceEvidenceId:Object.keys(input.sourceAnchors).find(k=>input.sourceAnchors[k].includes('小青先在入口看指示牌'))||Object.keys(input.sourceAnchors)[0],
    material:{focus:'找出位置、方向和交通資訊。',parallelScene:'朋友到火車站準備去海邊。',parallelQA:[{question:'朋友想去海邊，要先準備什麼？',answer:'朋友要先買車票。'}]},
    studyUnitAid:{production:{targetTerms:words},words:wordsAid,assessment:checks}};
   return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({studyUnit:one})}}]})};
  },'mock-provider',{}));
  await page.goto(url);
  const out=await page.evaluate(async({source,words,model,main,taskZh,taskEn})=>{
   const slides=[
    {title:'書市｜呈現',phase:'呈現',lines:model,lessonTiming:{phase:'情境詞彙｜呈現',coverageTargets:words}},
    {title:'書市｜練習',phase:'練習',questions:main.map(q=>({prompt:q.question,answer:q.answer})),lessonTiming:{phase:'情境詞彙｜練習',coverageTargets:words}},
    {title:'書市｜產出',phase:'產出',studentTask:taskZh,studentTaskEn:taskEn,lessonTiming:{phase:'情境詞彙｜產出',coverageTargets:words}}
   ];
   const d={source,sourceChecked:true,level:'A2',tbcl:'3',goals:['能安排交通與辨識方向'],slides};
   const reader=studyAlignedReader(d),group={id:'vocabulary-1-original',kind:'vocabulary',title:'交通資訊',words,pattern:'',lineIndices:[],sourceLines:[],sourcePractice:[],source,slides:slides.map(slide=>({slide}))};
   const request={draftScope:'study',studyKind:group.kind,studyUnitDesign:true,studyDepth:1,studyPedagogy:true,studyTargets:words,studyUnitWords:words,studyProductionTargets:words,studyUnitModel:studyDepthModel(group,reader),studyFixedProduction:studyFixedProduction(group),studyFixedMain:main,studyMainScene:'書市入口旁有指示牌及服務臺。',source,level:d.level,tbcl:d.tbcl,goal:d.goals[0],approved:true};
   const response=await window.mockDepthEdge(request);
   if(response.status!==200)return {status:response.status,error:response.body.error,reason:response.body.reason,detail:response.body.detail};
   const row=studyAlignedRow(response.body.draft.study[0],group),aid=row.studyUnitAid;
   const unit=studyBuildUnit(group,row,reader,aid,true);
   return {status:response.status,n:response.body.draft.study.length,models:unit.learning.modelLines.map(l=>({sp:l.sp,zh:l.zh})),words:unit.words.map(w=>w.w),checks:unit.assessment.items.length,task:unit.production.task,english:unit.production.instructionEn,issue:studyUnitIssue(unit,group,reader),cycle:studyCycleMatchesGroup(studyCycleRead(row.material),group),fixedMain:studyCycleRead(row.material).main};
  },{source,words,model,main,taskZh,taskEn});
  assert.equal(calls,1);assert.equal(out.status,200,JSON.stringify(out));assert.equal(out.n,1);assert.deepEqual(out.models,model);assert.deepEqual(out.words,words);assert.equal(out.checks,2);assert.deepEqual(out.fixedMain,main);assert.equal(out.issue,'');assert.equal(out.cycle,true);assert.equal(out.task,taskZh+'\n目標詞句：'+words.join('、'));assert.equal(out.english,taskEn+'\nTarget language: '+words.join('、'));assert.deepEqual(errors,[]);
  console.log('PASS actual isolated browser teacher group → strict single mock provider → canonical learner activity; fixed model, fixed main, task pair, 3 words, 2 checks, all gates.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
