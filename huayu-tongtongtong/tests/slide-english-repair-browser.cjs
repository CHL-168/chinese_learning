const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'launch.html'),'utf8');
const app='https://slide-skill-v2.test/launch.html';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/usr/bin/google-chrome';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/RicAAAAASUVORK5CYII=';
// Actual teacher navigation must reach controls/text on every continuation of
// the same original slide, without forcing a hidden DOM click or jumping slides.
async function seekOnOriginal(preview,target){
 const original=await preview.locator('[data-class-pos]').innerText();await target.scrollIntoViewIfNeeded();assert(await target.isVisible());assert.equal(await preview.locator('[data-class-pos]').innerText(),original);assert.equal(await preview.locator('[data-class-screen-caption]').count(),0);
}
async function run(browser,viewport){
 const p=await browser.newPage({viewport}),errors=[];p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(u.origin===new URL(app).origin&&['/site-ui-language.js','/course-home.js','/course-home.css'].includes(u.pathname))return r.fulfill({body:fs.readFileSync(path.join(root,u.pathname.slice(1))),contentType:u.pathname.endsWith('.js')?'application/javascript':'text/css'});
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  let json={ok:true,items:[]};
  if(u.pathname.endsWith('/huayu-teaching-draft')){const req=r.request().postDataJSON();assert.equal(req.action,'slide_language_review');assert(req.fields.length<=12);assert(req.fields.every(f=>f.aidKind==='vocab'||f.aidKind==='task'&&f.needPy===false&&f.needTr===true));assert(req.fields.every(f=>!f.text.includes('教師專屬')&&!f.text.includes('人們仍須查證')&&!f.text.includes('不論天氣如何')));json={fields:req.fields.map(f=>({id:f.id,text:f.text,py:f.needPy?'zīxùn':'',tr:f.aidKind==='task'?'Explain your opinion using '+(f.targets||[]).join(' ')+'.':'English translation.'}))};}
  if(u.pathname.endsWith('/token'))json={access_token:'fixture',user:{id:'teacher'}};
  if(u.pathname.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
  if(u.pathname.endsWith('_history'))json={classes:[],assignments:[],work:[]};
  if(u.pathname.endsWith('_snapshot_list'))json=[];
  return r.fulfill({headers:cors,json});
 });
 await p.goto(app);await p.locator('#who').fill('teacher@fixture.test');await p.locator('#pass').fill('fixture');await p.locator('#form button').click();await p.locator('#prep-steps').waitFor();
 await p.evaluate(img=>{
  const def=(module,phase,n,studentTitle,data)=>({title:studentTitle,studentTitle,lessonTiming:{phaseId:'ppp-'+module,phase,sessionIndex:n,coverageRevision:1,ruleRevision:3,minutes:5},teacherNotes:'教師專屬秘密指引',...data});
  const slides=[
   def('lex','呈現',1,'科技如何影響生活？',{image:img,sceneDescription:'科技情境圖',vocab:[{w:'科技',py:'kējì'},{w:'資訊'},{w:'便利'}],lines:[{zh:'科技讓資訊更便利。'}],questions:[{prompt:'你平常如何取得資訊？',answer:'教師專屬答案'}]}),
   def('form','呈現',1,'不論……都……',{cx:'[[不論]] [條件]，[[都]] [結果]',lines:[{zh:'不論天氣如何，他都會出門。'}]}),
   def('text','呈現',2,'先讀原文',{sourceCoverage:{kind:'text',segmentIndex:1},lines:[{zh:'首先，資訊變得隨手可得。'},{zh:'然而，人們仍須查證資訊的真偽。'},{zh:'因此，應培養媒體素養。'}]}),
   def('text','產出',2,'你的觀點',{studentTask:'用「觀點、例證、轉折」組織看法。',targetStructures:[],lines:[{zh:'首先，說出理由。'},{zh:'因此，說出結論。'}]}),
   def('text','產出',3,'一起討論',{studentTask:'小組討論科技與生活，運用「不論……都……」。',lessonTiming:{phaseId:'ppp-text',phase:'產出',coverageRevision:1,sessionIndex:3,ruleRevision:3,minutes:5,targetTerms:['不論……都……']},taskCard:{title:'科技調查',student:'小組分工，設計訪談問題。',outcome:'分享一項結論。',roles:[{name:'記錄員',instructions:'教師專屬角色資訊'}],rounds:[{minutes:3,action:'共同整理答案。'}]}}),
   def('cando','回顧',3,'我學會了什麼？',{lines:[{zh:'我能討論科技的影響。'}]})
  ];
  unit={...unit,title:'現代社會與科技｜版型測試',source:'測試資料',sourceChecked:true,tbcl:'4',level:'B1',goals:['能討論科技影響'],minutes:30,method:'溝通型',slides,study:[],exam:[]};
  planOK=true;syncHeader(true);renderItems();prepShow(4,false);drawDeck();
 },image);
 assert.deepEqual(await p.evaluate(()=>slideLanguageCandidates(unit.slides[2])),[],'原文閱讀頁無詞彙/任務待補');assert.deepEqual(await p.evaluate(()=>slideLanguageCandidates(unit.slides[3]).map(x=>({kind:x.aidKind,targets:x.targets,needPy:x.needPy}))),[{kind:'task',targets:[],needPy:false}]);
 if(viewport.width>=1000){const publicLesson=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json'),'utf8'));const unavailable=await p.evaluate(d=>{const failed=[];for(const [i,s] of d.slides.entries()){slideViewDecks.set(s,d.slides);if(s.studentTask&&s.studentTaskEn&&!classroomTaskEnglish(s))failed.push(i+1);}return failed;},publicLesson);assert.deepEqual(unavailable,[],'All existing approved demo task translations remain displayable');}
 const badge=p.locator('#slide-english-repair [role=status]');assert.match(await badge.textContent(),/詞彙英譯 3 處、任務英文 2 處、詞彙拼音 2 處/);const button=p.getByRole('button',{name:'一鍵補齊必要語言輔助'});await button.click();await badge.getByText(/尚缺 詞彙英譯 0 處、任務英文 0 處、詞彙拼音 0 處/).waitFor();
 assert.equal(await p.evaluate(()=>slideRepairEnglishCount(unit)),0);
 assert.equal(await p.evaluate(()=>unit.slides[0].lines[0].zh),'科技讓資訊更便利。');
 assert.equal(await p.evaluate(()=>unit.slides[0].lines[0].tr),undefined);assert.equal(await p.evaluate(()=>unit.slides[0].vocab[0].tr),'English translation.');assert.match(await p.evaluate(()=>unit.slides[3].studentTaskEn),/Explain your opinion/);
 assert.equal(await p.evaluate(()=>unit.slides[0].teacherNotes),'教師專屬秘密指引');
 assert.match(await p.locator('#slide-version').textContent(),/草稿/);
 await p.locator('#preview-classroom').click();
 const preview=p.locator('#classroom-presenter');await preview.waitFor();assert.equal(await preview.getByRole('button',{name:'一鍵補齊必要語言輔助'}).count(),0);
 assert.equal(await preview.locator('.huayu-target-words').isVisible(),true);
 assert.equal(await preview.locator('.huayu-target-words').isVisible(),true);
 await seekOnOriginal(preview,preview.locator('.deck-q-item[data-question="1"]>p'));assert.match(await preview.innerText(),/如何取得資訊/);assert.equal(await preview.getByText('教師專屬答案').isVisible(),false);const reveal=preview.locator('[data-class-answer]');await reveal.click();assert.equal(await preview.getByText('教師專屬答案').isVisible(),true);await reveal.click();assert.equal(await preview.getByText('教師專屬答案').isVisible(),false);
 const jump=preview.locator('[data-class-jump]');assert.equal(await jump.locator('optgroup').count(),4);assert(!/堂課/.test(await jump.innerHTML()));
 await jump.selectOption('2');assert.equal(await preview.locator('[data-slide-layout-key]').getAttribute('data-slide-layout-key'),'discourse-reader');
 await seekOnOriginal(preview,preview.getByText('教材原文',{exact:true}));assert.match(await preview.innerText(),/教材原文/);await seekOnOriginal(preview,preview.locator('.huayu-slide-lines .classroom-aid-zh').filter({hasText:/人們仍須查證/}).first());assert.match(await preview.innerText(),/人們仍須查證資訊的真偽/);assert.equal(await preview.locator('.slide-relation-map li').count(),3);
 assert.equal(await preview.getByText('教師專屬秘密指引').count(),0);
 assert.doesNotMatch(await preview.locator('[data-class-pos]').innerText(),/呈現|分鐘/);
 await jump.selectOption('3');assert.equal(await preview.locator('[data-slide-layout-key]').getAttribute('data-slide-layout-key'),'discourse-map');const english=preview.getByRole('button',{name:'英文說明'});await english.click();const hint=preview.locator('[data-task-en-content]');assert(await hint.isVisible());assert.match(await hint.textContent(),/Explain your opinion/);await english.click();assert.equal(await hint.isVisible(),false);
 await jump.selectOption('4');assert.equal(await preview.locator('[data-slide-layout-key]').getAttribute('data-slide-layout-key'),'task-card');await preview.getByRole('button',{name:'英文說明'}).click();assert.match(await preview.locator('[data-task-en-content]').innerText(),/不論……都……/);await preview.getByRole('button',{name:'英文說明'}).click();
 assert.equal(await preview.locator('.unit-task-card').evaluate(e=>e.open),true);await seekOnOriginal(preview,preview.getByText(/記錄員/).first());assert.match(await preview.innerText(),/記錄員/);assert.equal(await preview.getByText('教師專屬角色資訊').count(),0);
 await jump.selectOption('5');assert.equal(await preview.locator('[data-slide-layout-key]').getAttribute('data-slide-layout-key'),'lesson-reflection');
 const dims=await preview.locator('.classroom-slide').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));assert.ok(dims.scroll<=dims.client+2,JSON.stringify(dims));
 await preview.locator('[data-class-close]').click();assert.deepEqual(errors,[]);await p.close();
}
(async()=>{const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox']});try{for(const viewport of [{width:390,height:844},{width:1440,height:900}])await run(browser,viewport);console.log('PASS teacher one-click English aid, missing count, source fidelity, projection has no repair controls.');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
