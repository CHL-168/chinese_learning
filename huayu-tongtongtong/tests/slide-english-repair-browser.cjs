const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'launch.html'),'utf8');
const app='https://slide-skill-v2.test/launch.html';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/usr/bin/google-chrome';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/RicAAAAASUVORK5CYII=';
// Actual teacher navigation must reach controls/text on every continuation of
// the same original slide, without forcing a hidden DOM click or jumping slides.
async function seekOnOriginal(preview,target){
 const pager=preview.locator('.classroom-screen-nav'),position=preview.locator('[data-class-pos]'),original=await position.innerText();
 await pager.waitFor();await preview.page().waitForFunction(()=>{const a=document.querySelector('.classroom-slide'),n=Number(document.querySelector('.classroom-screen-nav')?.dataset.screenCount);return n>0&&a&&(a.scrollHeight<=a.clientHeight+2||n>1)});await preview.page().waitForTimeout(120);
 for(let attempts=0;attempts<35;attempts++){
  const i=Number(await pager.getAttribute('data-screen-index')),n=Number(await pager.getAttribute('data-screen-count'));
  if(await target.isVisible()&&await target.evaluate(e=>{const r=e.getBoundingClientRect(),a=e.closest('.classroom-slide').getBoundingClientRect();return r.top>=a.top-2&&r.bottom<=a.bottom+2}))return;
  if(i<=1)break;
  await preview.locator('[data-class-prev]').click();await preview.page().waitForTimeout(100);assert.equal(await position.innerText(),original);
 }
 for(let attempts=0;attempts<35;attempts++){
  if(await target.isVisible()&&await target.evaluate(e=>{const r=e.getBoundingClientRect(),a=e.closest('.classroom-slide').getBoundingClientRect();return r.top>=a.top-2&&r.bottom<=a.bottom+2}))return;
  const i=Number(await pager.getAttribute('data-screen-index')),n=Number(await pager.getAttribute('data-screen-count'));if(i>=n)break;
  await preview.locator('[data-class-next]').click();await preview.page().waitForTimeout(100);assert.equal(await position.innerText(),original);
 }
 assert.fail('Target not reachable on any continuation: '+String(target));
}
async function run(browser,viewport){
 const p=await browser.newPage({viewport}),errors=[];p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(u.origin===new URL(app).origin&&['/site-ui-language.js','/course-home.js','/course-home.css'].includes(u.pathname))return r.fulfill({body:fs.readFileSync(path.join(root,u.pathname.slice(1))),contentType:u.pathname.endsWith('.js')?'application/javascript':'text/css'});
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  let json={ok:true,items:[]};
  if(u.pathname.endsWith('/huayu-teaching-draft')){const req=r.request().postDataJSON();assert.equal(req.action,'slide_language_review');assert(req.fields.length<=12);json={fields:req.fields.map(f=>({id:f.id,text:f.text,tr:'English translation.'}))};}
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
   def('text','產出',2,'你的觀點',{studentTask:'用連接語說明看法。',lines:[{zh:'首先，說出理由。'},{zh:'因此，說出結論。'}]}),
   def('text','產出',3,'一起討論',{studentTask:'小組討論科技與生活。',taskCard:{title:'科技調查',student:'小組分工，設計訪談問題。',outcome:'分享一項結論。',roles:[{name:'記錄員',instructions:'教師專屬角色資訊'}],rounds:[{minutes:3,action:'共同整理答案。'}]}}),
   def('cando','回顧',3,'我學會了什麼？',{lines:[{zh:'我能討論科技的影響。'}]})
  ];
  unit={...unit,title:'現代社會與科技｜版型測試',source:'測試資料',sourceChecked:true,tbcl:'4',level:'B1',goals:['能討論科技影響'],minutes:30,method:'溝通型',slides,study:[],exam:[]};
  planOK=true;syncHeader(true);renderItems();prepShow(4,false);drawDeck();
 },image);
 const button=p.getByRole('button',{name:'一鍵補齊全課缺少的英文'});await button.click();await p.locator('#slide-english-repair [role=status]').getByText(/尚缺 0 處/).waitFor();
 assert.equal(await p.evaluate(()=>slideRepairEnglishCount(unit)),0);
 assert.equal(await p.evaluate(()=>unit.slides[0].lines[0].zh),'科技讓資訊更便利。');
 assert.equal(await p.evaluate(()=>unit.slides[0].lines[0].tr),'English translation.');
 assert.equal(await p.evaluate(()=>unit.slides[0].teacherNotes),'教師專屬秘密指引');
 assert.match(await p.locator('#slide-version').textContent(),/草稿/);
 await p.locator('#preview-classroom').click();
 const preview=p.locator('#classroom-presenter');await preview.waitFor();assert.equal(await preview.getByRole('button',{name:'一鍵補齊全課缺少的英文'}).count(),0);
 assert.equal(await preview.locator('.huayu-target-words').isVisible(),false);await preview.getByText('先看情境，再揭示生詞與例句',{exact:true}).click();
 assert.equal(await preview.locator('.huayu-target-words').isVisible(),true);
 const reveal=preview.locator('[data-deck-next]');await seekOnOriginal(preview,reveal);await reveal.click();await seekOnOriginal(preview,preview.getByText('你平常如何取得資訊？',{exact:true}));assert.match(await preview.innerText(),/如何取得資訊/);assert.equal(await preview.getByText('教師專屬答案').count(),0);
 const jump=preview.locator('[data-class-jump]');assert.equal(await jump.locator('optgroup').count(),3);
 await jump.selectOption('2');assert.equal(await preview.locator('[data-slide-layout-key]').getAttribute('data-slide-layout-key'),'discourse-reader');
 await seekOnOriginal(preview,preview.getByText('教材原文',{exact:true}));assert.match(await preview.innerText(),/教材原文/);await seekOnOriginal(preview,preview.getByText(/人們仍須查證資訊的真偽/).first());assert.match(await preview.innerText(),/人們仍須查證資訊的真偽/);assert.equal(await preview.locator('.slide-relation-map li').count(),3);
 assert.equal(await preview.getByText('教師專屬秘密指引').count(),0);
 assert.doesNotMatch(await preview.locator('[data-class-pos]').innerText(),/呈現|分鐘/);
 await jump.selectOption('3');assert.equal(await preview.locator('[data-slide-layout-key]').getAttribute('data-slide-layout-key'),'discourse-map');
 await jump.selectOption('4');assert.equal(await preview.locator('[data-slide-layout-key]').getAttribute('data-slide-layout-key'),'task-card');
 assert.equal(await preview.locator('.unit-task-card').evaluate(e=>e.open),true);await seekOnOriginal(preview,preview.getByText(/記錄員/).first());assert.match(await preview.innerText(),/記錄員/);assert.equal(await preview.getByText('教師專屬角色資訊').count(),0);
 await jump.selectOption('5');assert.equal(await preview.locator('[data-slide-layout-key]').getAttribute('data-slide-layout-key'),'lesson-reflection');
 const dims=await preview.locator('.classroom-slide').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));assert.ok(dims.scroll<=dims.client+2,JSON.stringify(dims));
 await preview.locator('[data-class-close]').click();assert.deepEqual(errors,[]);await p.close();
}
(async()=>{const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox']});try{for(const viewport of [{width:390,height:844}])await run(browser,viewport);console.log('PASS teacher one-click English aid, missing count, source fidelity, projection has no repair controls.');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
