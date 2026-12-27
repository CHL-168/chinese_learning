/*
 * Source/applicability gate through the real launch.html entry point.
 * Default = NEW synthetic holdout text-only unit, not actual B2 textbook.
 * HUAYU_SOURCE_FIXTURE=/private/path.json additionally checks a verified private
 * teaching-material transcript. All network requests are intercepted. No AI,
 * production read/write, real authentication, or student dispatch.
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {fixtureSlides}=require('./support/ppp-mock.cjs');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '../launch.html'), 'utf8');
const vendor = fs.readFileSync(path.join(__dirname, '../vendor/pinyin-pro-3.29.5.js'), 'utf8');
const index = JSON.parse(fs.readFileSync(path.join(__dirname,'../data/tbcl-2026-index.json'),'utf8'));
const app = 'https://dec23-source-acceptance.test/launch.html';
const cors = {'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const unfamiliar = {
 title: '共用工作室｜本次原創陌生教材（非官方 TBCL 範本）', level:'B2', tbcl:'5',
 text:[
  '社區原先有一間長期閒置的房間。為了讓居民共同使用，里長邀請工匠與志工一起整修。大家先討論空間的用途，再決定如何分配經費。',
  '有人擔心工作室太吵，也有人認為只要訂出時間規則就能解決問題。經過討論，居民決定先試辦一個月，蒐集意見後再調整。'
 ].map(zh=>({sp:'',zh})),
 dialog:[],
 vocab:['閒置','工匠','分配','蒐集','整修','調整'],
 grammar:['為了……','只要……就……'],
 provenance:'Synthetic holdout created specifically for this acceptance test, not claimed to be officially TBCL-reviewed.'
};
unfamiliar.source=['【篇章】',...unfamiliar.text.map(x=>x.zh),'---','【詞彙】','詞語 | 拼音 | 釋義',...[
 ['閒置','xiánzhì','idle'],['工匠','gōngjiàng','craftsperson'],['分配','fēnpèi','allocate'],['蒐集','sōují','collect'],['整修','zhěngxiū','renovate'],['調整','tiáozhěng','adjust']
].map(r=>r.join(' | ')),'---','【語法點】','(一) 為了……','(二) 只要……就……'].join('\n');
// OCR-shaped synthetic control: spaces in numbered grammar headings, metadata,
// example continuations and a numeric place name must not alter the teaching inventory.
const ocrControl={
 title:'社區便利設施｜OCR 分區測試',level:'B2',tbcl:'5',
 vocab:['公園','商場','205 大樓'],grammar:['……，此外，……','由於……'],
 dialog:[],text:[{sp:'',zh:'附近有公園和商場。'},{sp:'',zh:'此外，205 大樓也在附近。'}],
 origins:{core:2,supplement:1},provenance:'Synthetic OCR-shaped test; no private material or official TBCL claim.'
};
ocrControl.source=[
 '【課文：生活環境】',...ocrControl.text.map(x=>x.zh),'---',
 '【生詞表與例句】','No.   生詞   漢語拼音   詞性   英文翻譯','1   公園   gōngyuán   N   park','2   商場   shāngchǎng   N   mall','---',
 '【補充詞彙：地名與景點】','No.   生詞   漢語拼音   英文翻譯','1   205   大樓   èr líng wǔ dàlóu   building 205','---',
 '【語法點：此外的用法與例句】','( 一 )   ……，此外，……','漢語拼音 ： cǐwài','英文翻譯：besides','用法或語境：補充前面的資訊。','例 句 ：','1.   這裡有公園，此外還有圖書館。','---',
 '【語法點：由於的用法與例句】','( 二 )   由 於……','漢語拼音 ： yóuyú','英文翻譯：due to','例 句 ：','1.   由於天氣不好，活動取消了。','---',
 '【語法點：課後練習】','作答說明：請回答問題。','參考答案：不是新語法點。'
].join('\n');
const fixtures = [unfamiliar,ocrControl];
if (process.env.HUAYU_SOURCE_FIXTURE) fixtures.push(JSON.parse(fs.readFileSync(process.env.HUAYU_SOURCE_FIXTURE, 'utf8')));
const normalize=o=>String(o).normalize('NFKC').replace(/\s+/gu,'').replace(/[⋯…]+/gu,'…');
const key=l=>normalize((l.sp||'')+':'+l.zh);
const expectedPlanModules=x=>['ppp-lex','ppp-form','ppp-dialog',...(x.text.length?['ppp-text']:[])];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM || process.env.CHROMIUM || undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  let page=await browser.newPage({viewport:{width:1440,height:900}}), failComprehension=true,routeStudy=null;const errors=[], blocked=[], draftCalls=[],draftSlots=[],privateDraft=require('./fixture-prep-drafts.cjs')();
  async function attachPage(){page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.dismiss());
  await page.route('**/*', async r=>{
   const q=r.request(),u=new URL(q.url());
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
   if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
   if(u.pathname.endsWith('pinyin-pro-3.29.5.js'))return r.fulfill({body:vendor,contentType:'text/javascript'});
   if(u.pathname.endsWith('tbcl-2026-index.json'))return r.fulfill({json:index,headers:cors});
   if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
   const op=u.pathname.split('/').at(-1);
   let json;
   if(op==='token')json={access_token:'fixture',user:{id:'teacher-fixture'}};
   else if(op.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
   else if(op.endsWith('_history'))json={classes:[],assignments:[],work:[]};
   else if(op.endsWith('_material_library'))json={items:[]};
   else if(op.endsWith('_material_packages'))json=[];
   else if(op.endsWith('_class_links'))json={links:[]};
   else if(op.endsWith('_snapshot_list'))json=[];
   else if(op.endsWith('_prep_drafts'))json=privateDraft.respond(q.postDataJSON());
   else if(op==='huayu-teaching-draft'){const body=q.postDataJSON();draftCalls.push(body.phase.id);draftSlots.push({id:body.phase.id,slots:body.phase.slots.map(s=>s.id),blockRevision:body.phase.blockRevision,dialogueBlock:body.phase.dialogueBlock});if(body.phase.dialogueBlock==='comprehension'){const saved=Object.values(privateDraft.snapshot.unit.slideDraftCheckpoint.value.blocks).find(x=>x.partial);assert(saved);assert.deepEqual(body.phase.dialogueAnchor,saved.row.lines.map(l=>({sp:l.sp,zh:l.zh})));if(failComprehension){failComprehension=false;return r.fulfill({status:502,json:{code:'draft_shape_rejected',reason:'dialogue_evidence_id',error:'驗收：不合格理解線索'},headers:cors});}}json=fixtureSlides(body);}
   else if(op==='huayu-launch'&&routeStudy&&q.postDataJSON()?.draftScope==='study'){
    const response=await routeStudy(q.postDataJSON());return r.fulfill({status:response.status,json:response.body,headers:cors});
   }else {blocked.push(op);json={ok:false,error:'No actual backend calls permitted'};}
   return r.fulfill({json,headers:cors});
  });
  }
  async function login(){await attachPage();await page.goto(app);
  await page.locator('#who').fill('isolated@example.test');
  await page.locator('#pass').fill('fixture');
  await page.locator('#form button').click();
  await page.locator('#prep-steps').waitFor({state:'attached'});}
  await login();
  for(const f of fixtures){
   const report=await page.evaluate(f=>{
    const goals=['能理解原文訊息','能用本課說法表達','能在新情境完成任務'];
    const material={...unit,title:f.title,source:f.source,sourceChecked:true,level:f.level,tbcl:f.tbcl,goals,goal:goals[0],minutes:100,method:'溝通型',slides:[],study:[],exam:[]};
    const survey=lessonSurvey(material);
    let scope=typeof materialTeachingScope==='function'?materialTeachingScope(material):null;
    const methods=['溝通型','任務型','構式型'];
    const plans=methods.map(method=>{
     const phases=scopedPppBlueprint(method,null,goals,scope);
     return {method,minutes:phases.reduce((n,x)=>n+x.minutes,0),slotMinutes:phases.flatMap(x=>x.slots).reduce((n,x)=>n+x.minutes,0),
      phases:phases.map(x=>({id:x.id,title:x.title,minutes:x.minutes,integrated:x.integrated===true,extensionDialogue:x.extensionDialogue===true,targets:x.targets||[],stages:[...new Set(x.slots.map(s=>s.kind))],instruction:x.instruction}))};
    });
    return {vocab:survey.vocab.map(x=>x.w),origins:survey.vocab.reduce((a,w)=>(a[w.origin]=(a[w.origin]||0)+1,a),{}),grammar:survey.grammar,dialog:survey.dialog.map(x=>({sp:x.sp,zh:x.zh})),text:survey.text.map(x=>({sp:x.sp,zh:x.zh})),groups:survey.groups.flatMap(g=>g.words.map(w=>w.w)),warning:survey.warn,scope,plans};
   },f);
   console.log('Source gate:', JSON.stringify({fixture:f.title,provenance:f.provenance,wordCount:report.vocab.length,grammarCount:report.grammar.length,dialogCount:report.dialog.length,textCount:report.text.length,warnings:report.warning,plans:report.plans.map(p=>({method:p.method,minutes:p.minutes,modules:[...new Set(p.phases.map(x=>x.id))],cycles:p.phases.length}))}));
   assert.deepEqual(report.vocab.map(normalize).sort(),f.vocab.map(normalize).sort(),'complete verified vocabulary inventory');
   if(f.origins)assert.deepEqual(report.origins,f.origins,'core and supplementary place-name inventory remain distinct');
   assert.deepEqual(report.grammar.map(normalize).sort(),f.grammar.map(normalize).sort(),'complete verified grammar inventory');
   assert.deepEqual(report.dialog.map(key),f.dialog.map(key),'all original dialogue turns, in order');
   assert.deepEqual(report.text.map(x=>normalize(x.zh)).join(''),f.text.map(x=>normalize(x.zh)).join(''),'all original prose content in order');
   assert.deepEqual(report.groups.map(normalize).sort(),f.vocab.map(normalize).sort(),'every target word assigned');
   for(const plan of report.plans){
    assert.equal(plan.minutes,plan.slotMinutes);assert.ok(plan.minutes>0);
    const active=[...new Set(plan.phases.map(p=>p.id))];
    assert.deepEqual(active,expectedPlanModules(f),f.title+' must distinguish extension and original dialogue');
    assert.equal(plan.phases.find(p=>p.id==='ppp-dialog').extensionDialogue,!f.dialog.length);
    for(const p of plan.phases)assert.deepEqual([...p.stages].sort(),p.id==='ppp-cando'?[3]:p.integrated?[2]:[0,1,2],p.title+' separate 3P steps');
    const terms=plan.phases.filter(x=>x.id==='ppp-lex'&&!x.integrated).flatMap(x=>x.targets.map(normalize));
    const patterns=plan.phases.filter(x=>x.id==='ppp-form').flatMap(x=>x.targets.map(normalize));
    assert.deepEqual(terms.sort(),f.vocab.map(normalize).sort(),'complete vocabulary cycles in confirmed plan');
    assert.deepEqual(plan.phases.filter(x=>x.integrated).flatMap(x=>x.targets.map(normalize)).sort(),f.vocab.map(normalize).sort(),'full unit vocabulary integration');
    assert.deepEqual(patterns.sort(),f.grammar.map(normalize).sort(),'complete construction cycles in confirmed plan');
   }
   assert.equal(new Set(report.plans.map(x=>x.phases[0].instruction)).size,3,'methods have distinct rules (not proof of generated activities)');
  }

  const latestGate=await page.evaluate(()=>{
   const d={source:'【篇章】\n小美先買菜，再回家洗菜。她把菜洗好以後，大家一起煮飯。',sourceChecked:true,method:'溝通型',goals:['能說明活動順序']};
   const plan=scopedPppBlueprint(d.method,null,d.goals,materialTeachingScope(d)),talk=[{sp:'甲',zh:'你要做飯嗎？'},{sp:'乙',zh:'對，我先買菜。'},{sp:'甲',zh:'接著呢？'},{sp:'乙',zh:'回家一起煮飯。'}],picture='廚房裡兩個人準備食材。',newPicture='教室中有人準備小組活動。',prod={mode:'communicative',role:'組員',audience:'同學',purpose:'說明準備流程',product:'完整有序的安排',scaffold:['先說準備','再說成果'],referenceOptional:true};
   const deck=plan.flatMap(p=>p.slots.map(slot=>{
    if(slot.sourceOnly)return classroomDesignSourceSlide(d,p,slot,d.goals);
    const lessonTiming={...classroomSlideDesignTiming(p,slot),phaseId:p.id,coverageRevision:1};
    const row={title:'活動',studentTitle:'活動',lessonTiming,lines:[],vocab:[],questions:[{prompt:'你怎麼說？',answer:'先準備，再一起完成。'}],sceneDescription:picture};
    if(p.extensionDialogue){row.title='情境對話（延伸教材，非教材原文）';row.dialogueOrigin='extension';row.sourceCoverage={kind:'dialogue-extension',sourceRole:'extension'};if(slot.kind!==2)row.lines=talk;}
    if(p.id==='ppp-text'&&slot.kind===1){row.lines=slot.originalLines;lessonTiming.coverageKind='source-text';row.questions=slot.originalLines.map(l=>({prompt:'你怎麼說？',answer:l.zh}));}
    if(slot.kind===2){row.sceneDescription=newPicture;row.studentTask='向同學說明新情境的準備流程。';row.studentTaskEn='Explain the preparation process in the new situation to your classmates.';row.productionTask=prod;}
    return row;
   }));
   const fail=rows=>!!classroomCoverageProblem(d,rows),map=(predicate,update)=>deck.map(s=>predicate(s)?update(s):s),ext=s=>s.dialogueOrigin==='extension',p3=s=>s.lessonTiming.stage==='P3',text=s=>s.lessonTiming.phaseId==='ppp-text';
   return {valid:!fail(deck),originalDialogue:classroomSlideCoverage(d,deck).passage.find(p=>p.kind==='dialog').actual,missingExtension:fail(deck.filter(s=>!(ext(s)&&p3(s)))),fakeSource:fail(map(ext,s=>({...s,sourceCoverage:{kind:'dialog',sourceRole:'original'}}))),missingReading:fail(deck.filter(s=>s.lessonTiming.readingStage!=='source')),sameScene:fail(map(s=>text(s)&&p3(s),s=>({...s,sceneDescription:picture}))),missingP3:fail(deck.filter(s=>!(text(s)&&p3(s)))),cando:fail([...deck,{lessonTiming:{phaseId:'ppp-cando'}}])};
  });
  assert.deepEqual(latestGate,{valid:true,originalDialogue:0,missingExtension:true,fakeSource:true,missingReading:true,sameScene:true,missingP3:true,cando:true});
  console.log('Latest save guard: independent extension, exact full-text reading, new P3 scene, complete cycles, no Can-do',latestGate);
  const lists=await page.evaluate(()=>{
   const scope=source=>materialTeachingScope({sourceChecked:true,source});
   const plan=x=>scopedPppBlueprint('溝通型',20,['能在新情境運用教材內容'],scope(x)).map(z=>z.id);
   const onlyWords='【生詞】\n詞語 | 拼音 | 釋義\n公園 | gōngyuán | park\n圖書館 | túshūguǎn | library';
   const onlyGrammar='【語法點】\n(一) 如果……就……';
   let fail='';try{plan(onlyWords+'\n---\n【對話】\n');}catch(e){fail=e.message;}
   const numeric=cycleRecurrenceGaps({id:'ppp-lex',targets:['205 大樓','公園'],slots:[{kind:0},{kind:1},{kind:2}]},[{vocab:[{w:'205 大樓'},{w:'公園'}]},{questions:[{prompt:'想去哪裡？',answer:'我要去公園。'}]},{questions:[{prompt:'跟朋友說地點。',answer:'公園入口。'}]}]);
   return {lex:plan(onlyWords),form:plan(onlyGrammar),fail,numeric};
  });
  assert.deepEqual([...new Set(lists.lex)],['ppp-lex','ppp-cando'],'no invented source module for vocabulary-only material');
  assert.deepEqual(lists.form,['ppp-form','ppp-cando'],'no invented source module for construction-only material');
  assert.match(lists.fail,/未能辨識原文/,'explicit dialogue that cannot be read must stop with a source correction');
  assert.deepEqual(lists.numeric.words,['205 大樓'],'numbered place-name targets also get recurrence repair');

  const learner=await page.evaluate(()=>{
   const source='【篇章】\n這家店不僅方便。附近很安靜。這個地方不僅方便，也很安全。此外，還有圖書館。\n---\n【生詞】\n詞語 | 拼音 | 釋義\n方便 | fāngbiàn | convenient\n---\n【補充詞彙：地名】\nNo.   生詞   漢語拼音   英文翻譯\n1   205   大樓   èr líng wǔ dàlóu   building 205\n---\n【語法點】\n( 一 ) 不僅……也……\n( 二 ) ……，此外，……';
   const {reader}=readApprovedStudy({sourceChecked:true,source});
   const model=buildHuayuJourney({reader,title:'合成自學檢查',level:'B2',goals:['能補充資訊'],items:[],tbclConfirmed:true,tbclExtras:[{kind:'w',id:'official-mock',name:'附近',use:true}]});
   return {grammar:model.sections.find(s=>s.id==='structure').blocks[0].lines.map(l=>l.zh),additional:model.sections.find(s=>s.id==='structure').blocks[1].lines.map(l=>l.zh),vocabulary:model.vocabulary.map(w=>({word:w.word,source:w.source,sourceKey:w.sourceKey})),sections:model.sections.map(s=>s.id)};
  });
  assert.deepEqual(learner.grammar,['這個地方不僅方便，也很安全。'],'multi-anchor learner example must include both fixed forms, same sentence');
  assert.deepEqual(learner.additional,['此外，還有圖書館。'],'single marker with punctuation must trace to its original sentence');
  assert.deepEqual(learner.vocabulary,[{word:'方便',source:'教材詞彙',sourceKey:'journeySourceBook'},{word:'205 大樓',source:'教材補充詞彙',sourceKey:'journeySourceBookSupplement'},{word:'附近',source:'TBCL 補充',sourceKey:'journeySourceTbclSupplement'}]);
  assert.deepEqual(learner.sections,['vocabulary','structure','text'],'no invented dialogue in learner journey');
  // Actual teacher generation entry point for a new text-only material.
  // The network uses deterministic mock responses, not a live AI provider.
  await page.evaluate(()=>{
   const source='【篇章】\n社區原先有一間閒置房間，居民想改成共同工作室。大家先討論用途，再決定如何分配經費。\n\n有人擔心工作室太吵，因此大家訂出使用規則。\n\n管理委員會先開放試用一個月。居民依照試用結果提出改善辦法。';
   const goals=['能說明社區的安排','能討論共同工作空間'];
   unit={...unit,title:'社區工作空間｜隔離生成',source,sourceChecked:true,tbcl:'5',level:'B2',method:'溝通型',goals,goal:goals[0],slides:[],study:[],exam:[]};planOK=true;syncHeader(true);sourceReview.checked=sourceReview.parts.map(()=>true);unit.sourceChecked=true;approveTBCL(true);$('approval').checked=true;renderItems();showStage('materials');prepShow(3,false);
  });
  const next=page.locator('#prep-step-3 [data-prep-next="4"]');await next.click();await page.locator('#generate').click();
  await page.waitForFunction(()=>!slideGenerationActive&&!document.querySelector('#resume-slide-plan').hidden,null,{timeout:20000});
  const partial=Object.entries(privateDraft.snapshot.unit.slideDraftCheckpoint.value.blocks);assert.equal(partial.length,1);assert(partial[0][1].partial);assert.equal(partial[0][1].row.lines.length,4);assert.equal(partial[0][1].row.questions.length,0);assert.equal(privateDraft.snapshot.unit.slides.length,0);assert.deepEqual(draftSlots.map(x=>x.dialogueBlock),['turns','comprehension']);
  await page.close();page=await browser.newPage({viewport:{width:1440,height:900}});await login();await page.locator('#prep-material-library').click();await page.getByRole('button',{name:'繼續備課',exact:true}).click();await page.waitForFunction(()=>Object.values(unit.slideDraftCheckpoint?.value?.blocks||{}).some(x=>x.partial));await page.evaluate(()=>prepShow(4,false));await page.locator('#generate').click();
  await page.waitForFunction(()=>!busy&&document.querySelector('#slide-plan-progress')?.textContent.includes('已完成'),null,{timeout:40000});
  const generated=await page.evaluate(()=>({slides:unit.slides.length,gate:classroomCoverageProblem(unit,unit.slides),originalDialogue:classroomSlideCoverage(unit,unit.slides).passage.find(x=>x.kind==='dialog').actual,ext:unit.slides.filter(s=>s.dialogueOrigin==='extension').length,cando:unit.slides.filter(s=>s.lessonTiming.phaseId==='ppp-cando').length,reading:unit.slides.filter(s=>s.lessonTiming.readingStage==='source').flatMap(s=>s.lines).length,oneTask:unit.slides.filter(s=>s.lessonTiming.stage==='P3').every(s=>s.productionTask?.referenceOptional&&s.questions.length===1),translations:unit.slides.filter(s=>s.studentTask).every(s=>s.studentTaskEn),mapOnReading:unit.slides.filter(s=>s.discourseMap).length===1&&unit.slides.find(s=>s.discourseMap)?.lessonTiming.readingStage==='source',mapIndices:unit.slides.find(s=>s.discourseMap)?.discourseMap.nodes.flatMap(n=>n.sourceLineIndices),mapCount:unit.slides.find(s=>s.discourseMap)?.discourseMapSourceLineCount,readingIndices:unit.slides.filter(s=>s.lessonTiming.readingStage==='source').flatMap(s=>s.sourceLineIndices)}));
  assert.equal(generated.gate,'');assert.equal(privateDraft.snapshot.unit.slides.length,generated.slides);assert.equal(privateDraft.snapshot.unit.slideDraftCheckpoint,undefined);assert(privateDraft.revision>=4);assert.equal(generated.originalDialogue,0);assert.equal(generated.ext,3);assert.equal(generated.cando,0);assert.equal(generated.reading,5);assert.equal(generated.oneTask,true);assert.equal(generated.translations,true);assert.equal(generated.mapOnReading,true);assert.deepEqual(generated.mapIndices,[0,1,2,3,4]);assert.equal(generated.mapCount,5);assert.deepEqual(generated.readingIndices,[0,1,2,3,4]);assert.ok(generated.slides>=9);assert.deepEqual([...new Set(draftCalls)],['ppp-dialog','ppp-text']);assert(draftSlots.every(x=>x.blockRevision===1&&x.slots.length===1));assert.deepEqual(draftSlots.filter(x=>x.id==='ppp-dialog').map(x=>x.dialogueBlock||'normal'),['turns','comprehension','comprehension','normal','normal']);assert.equal(draftSlots.filter(x=>x.id==='ppp-text').length,6,'five original sentences across three paragraphs use 6 independent AI slots, never one six-slot request');
  console.log('B2 actual teacher generation entry (mock service)',generated);
  // Use the actual modular Edge core with a deterministic synthetic provider.
  // This verifies independently validated blocks and exact source binding for
  // the B2 extension/dialogue, discourse and integrated tasks; no live AI.
  const {generateStudyDraft}=await import('../supabase/functions/huayu-launch/study-draft-core.mjs');
  const paidStudy=[];
  const requestedStudy=[];routeStudy=async body=>{requestedStudy.push([body.studyKind,body.studyBlock]);return generateStudyDraft(body,async(_url,init)=>{
   const question=JSON.parse(init.body),input=JSON.parse(question.messages[1].content),block=input.block;paidStudy.push([input.kind,block]);
   const first=Object.entries(input.sourceAnchors)[0],model=input.unitModel||[],tag=input.kind+' '+paidStudy.length;
   let value;
   if(block==='practice'){
    const material=input.pedagogy?{focus:'觀察居民如何協調安排。',...(input.fixedMain?{}:{mainQA:[{question:'他們在哪裡見面？',answer:'他們在教室見面。'},{question:'接著要做什麼？',answer:'他們一起準備活動。'}]}),parallelScene:'另一組朋友準備週末活動，在公園集合。',parallelQA:[{question:'週末要怎麼安排？',answer:'我們先找地方，再約時間。'}]}:{focus:'觀察居民如何協調安排。',practice:'依材料說明安排的先後。',transfer:'向同伴介紹另一個社區的活動安排。'};
    value={prompt:'你會怎麼安排這件事？（'+tag+'）',stimulus:'朋友要準備一個活動。',hint:'先想時間和地點。',example:'我們先在教室見面，再一起準備。',options:[],material,sourceEvidenceId:first[0],...(model.length?{}:{modelLines:[]})};
   }else if(block==='production'){value={...(input.fixedProduction?{}:{taskZh:'向同伴說明週末安排。'}),...(input.fixedProduction?.instructionEn?{}:{instructionEn:'Explain your weekend plan to a partner.'}),targetTerms:[]};}
   else if(block==='discourse'){
    value={genre:'說明',title:'篇章結構',nodes:[{label:'事件開始',summary:model[0].zh,sourceLineIndices:[0]},{label:'其他安排',summary:model.slice(1).map(x=>x.zh).join(''),sourceLineIndices:model.slice(1).map((_,i)=>i+1)}]};
   }else if(block.startsWith('assessment-')){
    const [evidenceId,evidence]=Object.entries(input.evidenceAnchors).find(([id])=>id.startsWith('m'))||Object.entries(input.evidenceAnchors)[0];
    value={prompt:'根據本組教材，哪一個敘述符合所提供的資訊？',options:[evidence,'活動已取消，不必再討論。','居民拒絕共同使用空間。'],correct:0,feedback:'本組素材明確提供此項資訊。',wrongReasons:['','材料沒有說活動取消。','材料沒有說居民拒絕共同使用。'],evidenceId};
   }else throw Error('Unexpected B2 provider block '+block);
   return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({value})}}]})};
  },'fixture-provider',{});};
  const before=await page.evaluate(()=>{active='fixture-approved';slideDirtyUnits.delete(unit);unit.study=[];showStage('study');syncStudyReferenceChoice();return unit.source;});
  assert.equal(await page.locator('#study-stage-task').isDisabled(),true);
  assert.equal(await page.locator('#study-stage-media').isDisabled(),true);
  const startStudy=async kind=>{await page.locator('#study-stage-'+kind).click();await page.waitForFunction(kind=>!studyWorkbenchRun&&!busy&&document.querySelector('[data-study-generation-module="'+kind+'"]').dataset.generationState==='complete',kind,{timeout:120000});};
  await startStudy('text');assert.ok(requestedStudy.length>0&&requestedStudy.every(([k])=>k==='text'),'selected text sends only text groups');
  const keep=await page.evaluate(()=>A(unit.study).filter(x=>x.studyUnit?.kind==='text').map(x=>JSON.stringify(x.studyUnit)));
  // Pausing after an actual practice response must retain the valid block and
  // never send the next paid assessment request until the teacher resumes.
  const response=page.waitForResponse(r=>r.url().endsWith('/huayu-launch')&&r.request().postDataJSON()?.studyKind==='dialogue'&&r.request().postDataJSON()?.studyBlock==='practice');
  await page.locator('#study-stage-dialogue').click();await response;
  await page.locator('#study-workbench-stop').click();
  await page.waitForFunction(()=>!studyWorkbenchRun&&!busy,null,{timeout:30000});
  assert.deepEqual(requestedStudy.filter(([k])=>k==='dialogue'),[['dialogue','practice']]);
  assert.ok(await page.evaluate(()=>Object.values(unit.studyDraftCheckpoint?.groups||{}).some(v=>v.parts?.practice)),'accepted practice remains in private checkpoint');
  await startStudy('dialogue');
  assert.equal(requestedStudy.filter(([k,b])=>k==='dialogue'&&b==='practice').length,1,'pause then resume never re-sends accepted practice');
  assert.deepEqual(await page.evaluate(()=>A(unit.study).filter(x=>x.studyUnit?.kind==='text').map(x=>JSON.stringify(x.studyUnit))),keep,'other stages do not replace the earlier study units');
  await startStudy('task');
  const studyR6=await page.evaluate(before=>{
   const reader=activeStudyReader(unit),rows=A(unit.study),plan=studyAlignedPlan(unit,reader,{useSlides:true,lessonUnits:true}),units=rows.filter(r=>r.studyUnit),dialog=units.find(r=>r.studyUnit.kind==='dialogue'),text=units.find(r=>r.studyUnit.kind==='text');
   const issues=plan.map(g=>studyUnitIssue(rows.find(r=>r.studyCoverageId===g.id)?.studyUnit,g,reader)).filter(Boolean);
   return {originalUnchanged:unit.source===before,originalLines:reader.lines.length,units:units.length,groups:plan.length,dialogueExtension:dialog?.studyUnit.learning.extension,dialogueModel:dialog?.studyUnit.learning.modelLines.length,textModel:text?.studyUnit.learning.modelLines.length,textOrganizer:text?.studyUnit.learning.organizer?.length,checks:units.every(r=>r.studyUnit.production.checklist.length>0&&r.studyUnit.qualityRevision===1&&r.studyUnit.assessment.items.length>0),noFakeAudio:units.every(r=>r.studyUnit.learning.modelLines.every(l=>!l.playlistIds&&l.base===l.zh)),issues};
  },before);studyR6.requests=requestedStudy;
  assert.equal(studyR6.originalUnchanged,true);assert.equal(studyR6.originalLines,5);assert.equal(studyR6.units,studyR6.groups,JSON.stringify({studyR6,paidStudy}));assert.equal(studyR6.dialogueExtension,true);assert.equal(studyR6.dialogueModel,4);assert.ok(studyR6.textModel>=1);assert.ok(studyR6.textOrganizer>=2);assert.equal(studyR6.checks,true);assert.equal(studyR6.noFakeAudio,true);assert.deepEqual(studyR6.issues,[]);
  assert.ok(paidStudy.some(([kind,block])=>kind==='dialogue'&&block==='assessment-1'));assert.ok(paidStudy.some(([kind,block])=>kind==='text'&&block==='assessment-1'));assert.equal(privateDraft.snapshot.unit.study.length,studyR6.units);
  console.log('Modular B2 actual study generation, no real provider',studyR6,paidStudy);

  assert.deepEqual(errors,[]);
  console.log('PASS: isolated actual application source inventory, applicable module selection, content-only outline, complete target cycles and distinct rules. Actual AI and human pedagogical approval remain untested.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
