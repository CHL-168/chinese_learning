const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8');
const root=path.join(__dirname,'..');
const pdf=path.join(__dirname,'fixtures/tbcl4-modern-society-tech.pdf');
const app='https://tbcl4-pdf-flow.test/launch.html';
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/usr/bin/google-chrome';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const VOCAB=['科技','成為','缺少','不論','便利','隨著','依賴','獲得','資訊','教學','影片','甚至','解決','思考','弱','其次','價格','負擔','經濟','升級','造成','資源','浪費','挑戰','因此','保持','並','合理','適應','變化'];
const localPdfjs=process.env.HUAYU_TEST_PDFJS_DIR||'';
const MIME={'.html':'text/html; charset=utf-8','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.js':'application/javascript','.css':'text/css','.json':'application/json','.pdf':'application/pdf'};

function localFile(urlPath){
 const rel=decodeURIComponent(urlPath.replace(/^\//,''));
 const file=path.normalize(path.join(root,rel));
 if(!file.startsWith(root+path.sep)&&file!==root)return null;
 return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;
}

(async()=>{
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[],writes=[];
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('dialog',d=>d.accept());
 await page.context().route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url());
  if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(u.hostname==='cdn.jsdelivr.net'){
   if(localPdfjs&&u.pathname.startsWith('/npm/pdfjs-dist@4.10.38/')){
    const rel=u.pathname.slice('/npm/pdfjs-dist@4.10.38/'.length),candidate=path.resolve(localPdfjs,rel);
    if(!candidate.startsWith(path.resolve(localPdfjs)+path.sep)||!fs.existsSync(candidate))return r.fulfill({status:404,body:''});
    return r.fulfill({headers:cors,body:fs.readFileSync(candidate),contentType:'application/javascript'});
   }
   return r.continue();
  }
  if(u.hostname.endsWith('.supabase.co')||/\/(rest|auth|functions)\//.test(u.pathname)){
   writes.push(q.method()+' '+u.pathname);
   if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
   if(u.pathname.includes('/functions/'))return r.fulfill({status:503,headers:cors,json:{error:'blocked-local-flow'}});
   let json={ok:true,items:[]};
   if(u.pathname.endsWith('/token'))json={access_token:'fixture',user:{id:'teacher'}};
   if(u.pathname.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
   if(u.pathname.endsWith('_history'))json={classes:[],assignments:[],work:[]};
   if(u.pathname.endsWith('_snapshot_list'))json=[];
   return r.fulfill({headers:cors,json});
  }
  if(u.origin===new URL(app).origin){
   const file=localFile(u.pathname);
   if(file)return r.fulfill({body:fs.readFileSync(file),contentType:MIME[path.extname(file)]||'application/octet-stream'});
  }
  return r.fulfill({status:404,body:''});
 });

 await page.goto(app);
 await page.locator('#who').fill('teacher@fixture.test');
 await page.locator('#pass').fill('fixture');
 await page.locator('#form button').click();
 await page.locator('#prep-steps').waitFor();
 const t0=Date.now();
 await page.locator('#upload').setInputFiles(pdf);
 await page.waitForFunction(()=>/已讀取\s*24\s*頁/.test(document.querySelector('#material-info')?.innerText||''),null,{timeout:60000});
 const parseMs=Date.now()-t0;
 const parsed=await page.evaluate(vocab=>{
  const text=materialResult?.text||'';
  const pages=materialResult?.pageTexts||[];
  return {
   total:materialResult?.total,
   ocr:materialResult?.ocr,
   blanks:materialResult?.blanks||[],
   textLen:text.length,
   page5:pages.find(p=>p.n===5)?.text||'',
   page24:pages.find(p=>p.n===24)?.text||'',
   hasLesson:text.includes('在現代社會，科技已經成為'),
   vocab:vocab.filter(w=>text.includes(w)),
   grammar:['不論','隨著','首先','甚至','對……來說','總之','因此'].filter(w=>text.includes(w.replace('……',''))||text.includes(w)),
   noisy:/不不論|用用來|論論什麼|結都都/.test(text)
  };
 },VOCAB);
 assert.equal(parsed.total,24);
 assert.equal(parsed.ocr,0);
 assert.deepEqual(parsed.blanks,[]);
 assert.ok(parsed.textLen>10000&&parsed.textLen<40000,'parsed length '+parsed.textLen);
 assert.equal(parsed.hasLesson,true);
 assert.equal(parsed.vocab.length,30,'missing vocab: '+VOCAB.filter(w=>!parsed.vocab.includes(w)).join(','));
 assert.equal(parsed.noisy,false,'page noise remained');
 assert.match(parsed.page5,/「不論/);
 assert.match(parsed.page5,/結果都不會改變/);
 assert.match(parsed.page24,/不論/);
 assert.ok(parseMs<20000,'parse stalled '+parseMs+'ms');

 const report=await page.evaluate(zone=>{
  const d={source:zone.source,sourceMeta:zone.sourceMeta,sourceChecked:true,method:'溝通型',minutes:300,sessionMinutes:100,level:'B1',tbcl:'4',goals:['能說明科技的重要性','能比較科技利弊','能提出合理使用建議']};
  const scope=materialTeachingScope(d),plan=scopedPppBlueprint(d.method,null,d.goals,scope);
  const deck=plan.flatMap(p=>p.slots.map(slot=>{
    if(slot.sourceOnly)return slot.sourcePractice?classroomSourcePracticeSlide(d,p,slot,d.goals):slot.overview||slot.integration||slot.readingSource||slot.dialogueReading?classroomDesignSourceSlide(d,p,slot,d.goals):classroomSourceExampleSlide(d,p,slot,d.goals);
    const timing={...classroomSlideDesignTiming(p,slot),phaseId:p.id,coverageRevision:1,minutes:slot.minutes,sessionIndex:p.sessionIndex,sessionTotal:p.sessionTotal};
    if(slot.kind===1&&A(slot.originalLines).length)Object.assign(timing,{coverageKind:'source-'+p.id.slice(4)});
    else if(slot.kind===0&&A(p.targets).length)Object.assign(timing,{coverageKind:'target',coverageTargets:p.targets});
    return {title:'隔離覆蓋測試',lines:A(slot.originalLines).length?A(slot.originalLines):p.id==='ppp-form'?[{zh:'測試句一'},{zh:'測試句二'}]:[],vocab:A(p.targets).map(w=>({w})),lessonTiming:timing};
  }));
  const coverage=classroomSlideCoverage(d,deck);
  const output={vocab:scope.groups.flatMap(g=>g.targets).length,grammar:scope.grammar.length,dialogue:scope.sourceBatches.dialog.flat().length,prose:scope.sourceBatches.text.flat().length,examples:scope.grammarExamples.flatMap(g=>g.lines).length,practice:scope.worksheet.reduce((a,x)=>(a[x.type]=(a[x.type]||0)+1,a),{}),sessions:Object.fromEntries([...new Set(plan.map(p=>p.sessionIndex))].map(i=>[i,plan.filter(p=>p.sessionIndex===i).reduce((n,p)=>n+p.minutes,0)])),slides:deck.length,aiCalls:plan.filter(p=>p.id!=='ppp-cando').length,originalPages:deck.filter(s=>s.sourceCoverage).length,coverage,promptLengths:plan.filter(p=>p.id!=='ppp-cando').map(p=>classroomPhaseEvidence(d,p,d.source).source.length),missing:classroomSlideCoverage(d,deck.filter(s=>s.lessonTiming.coverageKind!=='source-text')).passage.find(p=>p.kind==='text').match};
  return output;
 },await page.evaluate(()=>({source:materialResult.text})));
 assert.equal(report.vocab,30);
 assert.equal(report.grammar,7);
 assert.equal(report.dialogue,0,'worksheet turns are practice, not original dialogue');
 assert.equal(report.prose,12);
 assert.equal(report.examples,28);
 assert.deepEqual(report.practice,{'warmup':1,'reading-practice':5,'vocab-practice':12,'order':1,'dialogue-practice':21,'integrated':3,'task':1});
 assert.deepEqual(report.sessions,{'1':report.slides},'positive internal compatibility slots, not a fixed total budget');
 assert.equal(report.coverage.vocabExamples,30);
 assert.equal(report.coverage.ok,true,JSON.stringify(report.coverage));
 assert.equal(report.missing,false);
 assert.ok(report.aiCalls>=8,'each actual target cycle is generated');
 assert.ok(report.originalPages>10);
 console.log('Actual complete-source plan:',JSON.stringify(report));
 // Public candidate is a teacher-reviewed representation of the same source.
 // The eight construction demos use teacher self-question/answer rather than
 // pre-shown second examples; a reading worksheet uses interactive question
 // prompts, with an exact original-row companion. Test both valid and invalid
 // representations against the locally parsed material, no private source.
 const publicDeck=JSON.parse(fs.readFileSync(process.env.HUAYU_TEST_PUBLIC_DECK||path.join(root,'data/guest-b1/lesson.json'),'utf8')).slides;
 const gate=await page.evaluate(({source,slides})=>{
  const d={source,sourceChecked:true};
  const coverage=classroomSlideCoverage(d,slides);
  const previous=unit;let material;
  try{unit={...unit,source,sourceChecked:true,slides};const snap=classroomSourceSnapshot(slides,false),html=classroomMaterialMarkup(snap);material={examples:snap.sections.filter(x=>x.kind==='example').flatMap(x=>x.lines).length,exercises:snap.sections.filter(x=>x.kind==='exercise').length,paragraphs:snap.chart.map(x=>x.lines.length),sourceComplete:html.includes('查看已核對教材完整來源')};}finally{unit=previous;}
  const example=slides.find(s=>s.activityRole==='teacher-model'&&s.lessonTiming.coverageTargets[0].includes('首先'));
  const worksheet=slides.find(s=>s.activityRole==='source-reading-practice');
  const text=slides.find(s=>s.lessonTiming.coverageKind==='source-text');
  if(!example||!worksheet||!text)throw Error('Missing reviewed coverage representation');
  const modify=(page,fn)=>slides.map(s=>s===page?fn(structuredClone(s)):s);
  const invalidForm=classroomSlideCoverage(d,modify(example,s=>({...s,questions:[{prompt:'其他事情？',answer:'我想吃飯。'}]}))).missingGrammar.length;
  const invalidPrompt=classroomSlideCoverage(d,modify(worksheet,s=>({...s,questions:s.questions.slice(1)}))).missingPractice.length;
  const invalidOriginal=classroomSlideCoverage(d,modify(worksheet,s=>({...s,sourceOriginalLines:s.sourceOriginalLines.slice(1)}))).missingPractice.length;
  const invalidText=classroomSlideCoverage(d,modify(text,s=>({...s,lines:s.lines.slice(1)}))).passage.find(x=>x.kind==='text').match;
  const mapAt=slides.findIndex(s=>s.discourseMap),taskAt=slides.findIndex(s=>s.studentTaskEn);const assist=mapAt>=0&&taskAt>=0?{translated:slides.filter(s=>s.studentTask&&s.studentTaskEn).length,mapNodes:slides[mapAt].discourseMap.nodes.length,missingTranslation:!!classroomAssistanceProblem(d,modify(slides[taskAt],s=>({...s,studentTaskEn:''}))),teacherOmit:!classroomAssistanceProblem(d,modify(slides[taskAt],s=>({...s,studentTaskEn:'',studentTaskEnOmitted:'teacher-edited'}))),badMap:!!classroomAssistanceProblem(d,modify(slides[mapAt],s=>({...s,discourseMap:{...s.discourseMap,nodes:s.discourseMap.nodes.slice().reverse()}})))}:null;return {assist,material,latestIssue:classroomCoverageProblem(d,slides),ok:coverage.ok,missing:[coverage.missingWords.length,coverage.missingGrammar.length,coverage.missingPractice.length],actualText:coverage.passage.find(x=>x.kind==='text').actual,invalidForm,invalidPrompt,invalidOriginal,invalidText,minutes:slides.reduce((n,s)=>n+s.lessonTiming.minutes,0),pages:slides.length};
 },{source:await page.evaluate(()=>materialResult.text),slides:publicDeck});
 assert.deepEqual(gate,{assist:{translated:98,mapNodes:4,missingTranslation:true,teacherOmit:true,badMap:true},latestIssue:'',material:{examples:58,exercises:44,paragraphs:[3,3,3,3],sourceComplete:true},ok:true,missing:[0,0,0],actualText:12,invalidForm:1,invalidPrompt:1,invalidOriginal:1,invalidText:false,minutes:373,pages:98},JSON.stringify(gate));
 console.log('Reviewed public candidate save coverage and negative gates',JSON.stringify(gate));
 // Open the actual teacher preview and click the complete-material toolbar;
 // verify this is accessible in the UI, not merely a data/report assertion.
 await page.evaluate(({source,slides})=>{window.__beforeMaterialPreview={unit,deckIndex};unit={...unit,source,sourceChecked:true,slides:slides.map(s=>({...s,imageId:undefined}))};deckIndex=79;openClassroom(true);},{source:await page.evaluate(()=>materialResult.text),slides:publicDeck});
 const teacherPresenter=page.locator('#classroom-presenter');
 await teacherPresenter.waitFor({state:'visible'});
 await teacherPresenter.locator('[data-class-material]').click();
 const teacherMaterial=teacherPresenter.locator('.classroom-material-dialog[open]');
 await teacherMaterial.waitFor({state:'visible'});
 const teacherMaterialReport=await teacherMaterial.evaluate((e,originalQuestions)=>{
  const sections=[...e.querySelectorAll('section')],exampleSections=sections.filter(s=>/^原詞彙例句｜|^原構式例句｜/u.test(s.querySelector('h4')?.textContent||'')),exerciseSections=sections.filter(s=>!exampleSections.includes(s));
  const norm=v=>String(v||'').normalize('NFKC').replace(/^\s*\d+[.．、)]\s*/u,'').replace(/\s+/gu,'');
  const exerciseLines=exerciseSections.flatMap(s=>[...s.querySelectorAll('p')].map(p=>norm(p.textContent)));
  return {exampleLines:exampleSections.reduce((n,s)=>n+s.querySelectorAll('p').length,0),exerciseSections:exerciseSections.length,paragraphs:[...e.querySelectorAll('.classroom-original-paragraph')].map(p=>p.querySelectorAll('[data-original-sentence]').length),originalReadingQuestions:originalQuestions.filter(q=>exerciseLines.includes(norm(q.zh))).length};
 },publicDeck.find(s=>s.activityRole==='source-reading-practice').sourceOriginalLines);
 assert.deepEqual(teacherMaterialReport,{exampleLines:58,exerciseSections:44,paragraphs:[3,3,3,3],originalReadingQuestions:5});
 await teacherMaterial.locator('[data-class-material-close]').click();await teacherPresenter.locator('[data-class-close]').click();
 await page.evaluate(()=>{unit=window.__beforeMaterialPreview.unit;deckIndex=window.__beforeMaterialPreview.deckIndex;delete window.__beforeMaterialPreview;});
 console.log('Teacher classroom material dialog',JSON.stringify(teacherMaterialReport));
// Aligned self-study uses the very same tracked PDF parsed in this browser.
 const o=await page.evaluate(async input=>{const d={title:'現代社會與科技',source:input.source,sourceMeta:input.sourceMeta,sourceChecked:true,method:'溝通型',minutes:300,sessionMinutes:100,level:'B1',tbcl:'4',goals:['能說明科技的重要性','能比較科技利弊','能提出合理使用建議'],slides:[],study:[],exam:[]};
const scope=materialTeachingScope(d), plan=scopedPppBlueprint(d.method,d.minutes,d.goals,scope);
d.slides=plan.flatMap(p=>p.slots.map((s,i)=>{if(s.sourceOnly)return s.sourcePractice?classroomSourcePracticeSlide(d,p,s,d.goals):s.overview||s.integration?classroomDesignSourceSlide(d,p,s,d.goals):classroomSourceExampleSlide(d,p,s,d.goals);return {title:p.label||p.id,stage:['呈現','練習','產出','回顧'][s.kind],lessonTiming:{...classroomSlideDesignTiming(p,s),phaseId:p.id,phase:['呈現','練習','產出','回顧'][s.kind],coverageRevision:1,coverageTargets:p.targets},lines:A(s.originalLines),questions:s.kind===1||s.kind===2?[{prompt:p.id+'-'+p.cycle+'-'+s.kind+' '+(A(p.targets).join('、')||A(p.originalLines).map(x=>x.zh).join('')).slice(0,60)+'？',answer:'Fixture response'}]:[],studentTask:'Fixture extension'};}));
const reader=studyAlignedReader(d), groups=studyAlignedPlan(d,reader);
const solo=studyAlignedPlan(d,reader,{useSlides:false});
if(JSON.stringify(groups.map(g=>g.id))!==JSON.stringify(solo.map(g=>g.id))||solo.some(g=>g.slidePages.length))throw Error('Switching approved slide reference must not change source group identity');
if(groups.some(g=>g.kind==='vocabulary'&&g.title===g.words.join('、')))throw Error('Vocabulary titles must not concatenate word lists');
const rows=groups.map(g=>studyAlignedFromSlides(g)||studyAlignedRow({prompt:'測試練習 '+g.id,hint:'回到原文',example:'測試參考',stimulus:g.source,material:{focus:'先讀原文',practice:'自行回答',transfer:'換個場景'}},g));
if(!rows.every(r=>r?.media.enabled&&r.media.read.prompt&&r.media.read.stimulus))throw Error('Generated rows must be eligible for the teacher Azure audio batch');
reader.learningPlan=studyAlignedPublic(groups,rows);d.study=rows;attachStudyReader(rows,reader);
const journey=buildHuayuJourney({title:d.title,level:'B1',reader,items:rows});
const legacy=studyAlignedPlan(d,reader,{useSlides:false,legacyGroups:true});
const oldRows=legacy.map(g=>studyAlignedRow({prompt:'原核准練習 '+g.id,hint:'回到原文',example:'原參考說法',stimulus:g.source,material:{focus:'先讀原文',practice:'自行回答',transfer:'換個場景'}},g));
const oldReader={...reader,learningPlan:studyAlignedPublic(legacy,oldRows)},oldD={...d,study:oldRows};attachStudyReader(oldRows,oldReader);
const prior=JSON.stringify(oldReader.learningPlan.map(g=>g.id));if(alignedStudyCoverageIssue(oldD))throw Error('舊核准自學應維持來源覆蓋與已存ID');if(JSON.stringify(activeStudyReader(oldD).learningPlan.map(g=>g.id))!==prior)throw Error('既有學習計畫ID不可重算');

return {counts:{words:reader.vocab.length,grammar:reader.grammar.length,lines:reader.lines.length},planned:groups.map(g=>({kind:g.kind,title:g.title,words:g.words.length,examples:g.examples.length,practice:g.sourcePractice.length,indices:g.lineIndices,pages:g.slidePages.length,ref:g.reference.length})),sections:journey.sections.map(s=>({id:s.id,blocks:s.blocks.length,practice:s.blocks.filter(b=>Number.isInteger(b.practiceIndex)).length})),complete:alignedStudyCoverageIssue(d)};
 },await page.evaluate(()=>({source:materialResult.text})));
 assert.deepEqual(o.counts,{words:30,grammar:7,lines:12});assert.equal(o.planned.filter(x=>x.kind==='structure').length,7);assert.equal(o.planned.filter(x=>x.kind==='text').length,4);assert.equal(o.planned.filter(x=>x.kind==='dialogue').length,0);assert.equal(o.planned.filter(x=>x.kind==='vocabulary').reduce((n,x)=>n+x.words,0),30);assert.equal(o.planned.filter(x=>x.kind==='structure').reduce((n,x)=>n+x.practice,0),21);assert.equal(o.planned.filter(x=>x.kind==='structure').reduce((n,x)=>n+x.examples,0),28);assert.equal(o.planned.filter(x=>x.kind==='vocabulary').reduce((n,x)=>n+x.examples,0),30);assert.equal(o.complete,'');assert(o.sections.every(s=>s.practice===s.blocks));
 console.log("B1 full self-study source gate",JSON.stringify(o.sections));
const combined=await page.evaluate(()=>{
 const src='【詞彙】\n詞語 | 拼音 | 釋義\n咖啡 | kāfēi | coffee\n早上 | zǎoshang | morning\n【句型】\n先……再……\n例：我先吃早餐，再去上課。\n【對話】\n小明：你早上想喝什麼？\n小美：我想先喝咖啡，再去上課。\n【篇章】\n今天早上小明去買咖啡。他買好咖啡以後去了學校。\n【綜合任務】\n說明你早上的安排。';
 const d={title:'早上的安排',source:src,sourceChecked:true,level:'A2',tbcl:'3',goals:['能說明自己的早上安排'],slides:[],study:[]};
 const reader=studyAlignedReader(d),groups=studyAlignedPlan(d,reader,{useSlides:false});
 return {kinds:[...new Set(groups.map(g=>g.kind))],dialogue:reader.lines.filter(l=>l.sp).map(l=>l.zh),text:reader.lines.filter(l=>!l.sp).map(l=>l.zh),linked:groups.every(g=>!g.slidePages.length)};
});
assert.ok(combined.kinds.includes('dialogue')&&combined.kinds.includes('text'),JSON.stringify(combined));
assert.ok(combined.dialogue.some(l=>l.includes('咖啡'))&&combined.text.some(l=>l.includes('學校'))&&combined.linked,JSON.stringify(combined));



 // The actual parsed B1 PDF has a standalone prose passage. Check the new
 // source-scoped planner before opening a legacy multi-module snapshot below.
 const scoped=await page.evaluate(vocab=>{
  const p2=materialResult.pageTexts.find(p=>p.n===2).text;
  const start=p2.indexOf('在現代社會，科技已經成為');
  const passage=p2.slice(start).replace(/\n\d+\s*$/,'').trim();
  const source=['【篇章】',passage,'---','【詞彙】','詞語 | 拼音 | 釋義',...vocab.map(w=>w+' | fixture | fixture')].join('\n');
  const d={source,sourceChecked:true};
  const scope=materialTeachingScope(d),plan=scopedPppBlueprint('任務型',100,['能說明科技帶來的問題'],scope);
  return {start,vocab:new Set(plan.filter(x=>x.id==='ppp-lex').flatMap(x=>x.targets||[])).size,hasText:plan.some(x=>x.id==='ppp-text'),hasDialog:plan.some(x=>x.id==='ppp-dialog'),minutes:plan.reduce((n,x)=>n+x.minutes,0)};
 },VOCAB);
 assert.ok(scoped.start>=0);assert.equal(scoped.vocab,30);assert.equal(scoped.hasText,true);assert.equal(scoped.hasDialog,false);assert.equal(scoped.minutes,100);


 await page.evaluate(VOCAB=>{
  const goals=['能運用進階級詞彙與結構討論科技對現代社會的影響','能分析科技對學生、工作者與長者的影響','能結合生活經驗提出對科技與社會文化的見解'];
  const source=materialResult.text;
  const slides=pppBlueprint('任務型',50,goals).flatMap(x=>x.slots.map((a,j)=>{
   const ppp=a.kind===3?'回顧':['呈現','練習','產出'][a.kind];
   const lex=x.id==='ppp-lex',form=x.id==='ppp-form',dialog=x.id==='ppp-dialog',text=x.id==='ppp-text';
   return {
    title:x.title+' '+ppp,studentTitle:lex?'科技怎麼改變生活？':form?'不論……都……怎麼用？':dialog?'科技對你來說有什麼影響？':text?'讀一讀：現代社會與科技':'今天學會了什麼？',
    studentTask:a.kind===2?'用本課詞彙和句型完成任務。':'看本頁內容並完成練習。',
    body:'教師備課：對齊《現代社會與科技》。',teacherNotes:'先帶讀，再請學生用本課說法回答。',
    lessonTiming:{method:'任務型',phase:x.title+'・'+ppp,phaseId:x.id,minutes:a.minutes},
    questions:[{prompt:'科技帶來哪些便利？',answer:'科技讓學習和工作更方便。'}],
    lines:dialog?[{sp:'老師',zh:'不論是學習還是工作，科技都讓生活更方便。'},{sp:'學生',zh:'對學生來說，線上學習很便利。'},{sp:'老師',zh:'總之，我們要合理使用科技。'}]:[{sp:'',zh:text?'總之，科技不但給我們帶來了許多便利，也帶來了挑戰。':'隨著科技的發展，生活變得更方便。'}],
    vocab:VOCAB.slice(0,8).map(w=>({w})),
    taskCard:a.kind===2?{title:'科技生活調查',student:'兩人一組，訪問一位同學並報告。',extension:'如果對方是長者，請換一個提問。',outcome:'向全班報告發現。',observation:['有用本課句型'],questions:['你們訪問了誰？'],rounds:[{minutes:3,action:'先擬問題，再輪流說。'}]}:undefined
   };
  }));
  unit={...unit,title:'現代社會與科技',source,tbcl:'4',level:'B1',sourceChecked:true,goals,minutes:50,goal:goals[0],method:'任務型',slides,
   study:[
    {prompt:'請聽讀課文第一段，並說出科技帶來的一個便利。',hint:'不論是學習還是工作',example:'不論是學習還是工作，科技都讓生活更方便。'},
    {prompt:'請用「隨著……」說出一個科技變化。',hint:'隨著科技的發展',example:'隨著科技的發展，生活變得更方便。'},
    {prompt:'請用「對……來說」說明科技對長者的影響。',hint:'對……來說',example:'對長者來說，智能設備有利也有弊。'},
    {prompt:'請用本課詞彙提出合理使用科技的建議。',hint:'合理、依賴、思考',example:'我們應該保持獨立思考，合理使用科技。'}
   ],
   exam:[
    {type:'reading',kind:'閱讀',prompt:'科技的進步對學習和工作有哪些幫助？',stimulus:'科技的進步讓人們可以更容易地獲得資訊。',options:['更容易獲得資訊','產品價格一定比較低','人們不必再思考'],answer:0,why:['','課文沒有說價格比較低。','課文提醒人們仍要自己思考。']},
    {type:'reading',kind:'閱讀',prompt:'為什麼有些家庭覺得科技產品是負擔？',stimulus:'科技產品的價格比一般商品高。',options:['價格比較高','產品都免費','升級速度很慢'],answer:0,why:['','課文沒有說免費。','課文說升級速度很快。']},
    {type:'listening',kind:'聽力',script:'女生：不論工作多忙，你都會運動嗎？\n男生：不論多忙，我都會抽空走路。',prompt:'男生會怎麼做？',options:[{t:'完全不運動'},{t:'抽空走路'},{t:'每天游泳'}],answer:1},
    {type:'speaking',kind:'口語',prompt:'請用「對……來說」說說科技對學生的影響。',sample:'對學生來說，網路可以提供很多資訊。',keys:['對','來說','科技']}
   ]};
  planOK=true;syncHeader(true);renderItems();prepShow(4,false);drawDeck();
 },VOCAB);

 await page.locator('#slide-viewer').waitFor();
 if(await page.locator('#slide-viewer').getAttribute('data-outline')==='collapsed')await page.locator('#slide-outline-expand').click();
 assert.equal(await page.locator('.slide-module-group').count(),5);
 for(const title of ['詞彙','結構','對話','篇章'])assert.match(await page.locator('#slide-thumb-list').innerText(),new RegExp(title+'｜\\d+ 頁'));
 assert.match(await page.locator('#slide-thumb-list').innerText(),/Can-do 回顧/);
 const slideCount=await page.evaluate(()=>unit.slides.length);
 assert.ok(slideCount>=13,'slides should cover five modules without a hard page cap, got '+slideCount);
 await page.locator('#slide-outline-toggle').click();
 assert.equal(await page.locator('#slide-viewer').getAttribute('data-outline'),'collapsed');
 await page.locator('#slide-outline-expand').click();
 assert.ok(await page.locator('#slide-outline-dialog[open]').isVisible());
 await page.locator('#slide-outline-toggle').click();
 await page.locator('#slide-present-toggle').click();
 const fullPreview=page.locator('#classroom-presenter');await fullPreview.waitFor();
 assert.equal(await fullPreview.locator('.classroom-shell').evaluate(el=>el.classList.contains('classroom-clean-projection')),true);
 assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('slide-presenting')),false);
 await fullPreview.locator('[data-class-close]').click();
 const before=await page.evaluate(()=>deckIndex);
 await page.locator('#slide-stage').click();
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.evaluate(()=>deckIndex),before+1);
 await page.locator('#slide-stage').click();
 await page.keyboard.press('ArrowLeft');
 const tools=page.locator('#slide-teacher-tools');
 if(!await tools.evaluate(el=>el.open))await tools.locator(':scope > summary').click();
 const guide=page.locator('#slide-teacher-guide');
 if(await guide.count()){assert(await guide.isVisible());assert.match(await guide.innerText(),/教師如何引導|引導語|帶讀|本頁/);}
 const beforeAdd=await page.evaluate(()=>unit.slides.length);
 await page.locator('#add-slide-module').selectOption('form');
 await page.locator('#add-slide-ppp').selectOption('產出');
 await page.locator('#add-slide-page').click();
 assert.equal(await page.evaluate(()=>unit.slides.length),beforeAdd+1);
 if(!await tools.evaluate(el=>el.open))await tools.locator(':scope > summary').click();
 await page.locator('#move-slide-order-prev').click();
 if(!await tools.evaluate(el=>el.open))await tools.locator(':scope > summary').click();
 await page.locator('#delete-slide-page').click();
 assert.equal(await page.evaluate(()=>unit.slides.length),beforeAdd);

 await page.locator('[data-staff-tab="study"]').click();
 assert.equal(await page.locator('#study').isVisible(),true);
 assert.match(await page.locator('#study').innerText(),/學生自學/);
 await page.locator('[data-guide-help="study"]').click();
 assert.equal(await page.locator('#guide-page').isVisible(),true);
 await page.locator('[data-staff-tab="exam"]').click();
 assert.equal(await page.locator('#exam').isVisible(),true);
 const examText=await page.locator('#exam').innerText();
 assert.equal(/拼音|英文翻譯/.test(examText),false);
 await page.locator('[data-staff-tab="tbcl"]').click();
 await page.locator('#staff-tbcl-local').waitFor();
 await page.waitForFunction(()=>/已從原文對上|無法載入|請先上傳/.test(document.querySelector('#staff-tbcl-local')?.innerText||document.querySelector('#staff-tbcl-note')?.innerText||''),null,{timeout:20000});
 const tbcl=await page.locator('#staff-tbcl-local').innerText();
 assert.match(tbcl,/TBCL 第 4 級/);
 assert.match(tbcl,/科技/);
 assert.match(tbcl,/不論/);
 assert.equal(/週末、天氣、出門/.test(tbcl),false);
 await page.locator('[data-staff-tab="guide"]').click();
 await page.locator('[data-guide-view="idea"]').click();
 await page.locator('#guide [data-guide-card="tbcl"]').click();
 // The feature guide now opens the actual public example in a separate tab.
 // Verify that this is the correct analysis and teacher context survives it.
 const beforeGuide=await page.evaluate(()=>({title:unit.title,source:unit.source,jwt,stage:teacherStage}));
 const writeCount=writes.length;
 const direct=page.locator('#guide-card-detail [data-guide-feature-demo="analysis"]');
 assert.equal(await direct.getAttribute('target'),'_blank');
 const [analysisDemo]=await Promise.all([page.waitForEvent('popup'),direct.click()]);
 await analysisDemo.locator('#public-b1-table tbody tr').first().waitFor({state:'visible'});
 assert.equal(await analysisDemo.evaluate(()=>publicB1Guest.title),'現代社會與科技');
 assert.equal(await analysisDemo.evaluate(()=>window.opener),null);
 await analysisDemo.locator('#public-b1-return').click();
 await Promise.all([analysisDemo.waitForEvent('close'),analysisDemo.locator('#public-demo-exit').click()]);
 assert.deepEqual(await page.evaluate(()=>({title:unit.title,source:unit.source,jwt,stage:teacherStage})),beforeGuide);
 assert.equal(writes.length,writeCount);
 assert.equal(await page.locator('#guide-page').isVisible(),true);
 await page.locator('[data-guide-view="howto"]').click();
 assert.equal(await page.locator('#guide-howto svg').count(),1);
 await page.locator('[data-guide-unit="exam"]').click();
 await page.locator('[data-guide-go="exam"]').click();
 assert.equal(await page.locator('#exam').isVisible(),true);

 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 assert.ok(overflow<=1,'overflow '+overflow);
 const unexpected=writes.filter(x=>/huayu-materials|huayu-teaching-draft|huayu-tbcl/.test(x));
 assert.deepEqual(unexpected,['POST /functions/v1/huayu-materials']);
 assert.deepEqual(errors.filter(x=>!/503|Failed to load resource/.test(x)),[]);
 console.log(JSON.stringify({parseMs,pages:parsed.total,textLen:parsed.textLen,vocab:parsed.vocab.length,slides:slideCount,writes:writes.length},null,2));
 console.log('PASS: TBCL 4 PDF parse, source-scoped prose plan, legacy outline unchanged, study/exam/TBCL/guide flow, no production writes.');
 await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;process.exit(1);});
