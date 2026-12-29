const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../launch.html'),'utf8');
const app='https://formal-slide-upgrade.test/launch.html';
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/usr/bin/google-chrome';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};

async function run(browser, viewport){
 const page=await browser.newPage({viewport});
 const errors=[];
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('dialog',d=>d.accept());
 await page.route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url());
  if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(u.origin===new URL(app).origin&&['/site-ui-language.js','/course-home.js','/course-home.css'].includes(u.pathname)){
   const file=path.join(__dirname,'..',u.pathname.slice(1));
   return r.fulfill({body:fs.readFileSync(file),contentType:u.pathname.endsWith('.js')?'application/javascript':'text/css'});
  }
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  let json={ok:true,items:[]};
  if(u.pathname.endsWith('/token'))json={access_token:'fixture',user:{id:'teacher'}};
  if(u.pathname.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
  if(u.pathname.endsWith('_history'))json={classes:[],assignments:[],work:[]};
  if(u.pathname.endsWith('_snapshot_list'))json=[];
  return r.fulfill({headers:cors,json});
 });
 await page.goto(app);
 await page.locator('#who').fill('teacher@fixture.test');
 await page.locator('#pass').fill('fixture');
 await page.locator('#form button').click();
 await page.locator('#prep-steps').waitFor();
 await page.evaluate(()=>{
  const goals=['能說出計畫','能詢問行程','能改變地點再說'];
  const slides=pppBlueprint('溝通型',100,goals).flatMap(x=>x.slots.map((a,j)=>({
   title:'週末安排 '+x.id+j,studentTitle:'你週末想去哪裡？',studentTask:a.kind===2?'說出你的計畫。':'',
   body:'教師備課說明',teacherNotes:'先帶讀，再請學生回答。',
   lessonTiming:{method:'溝通型',phase:x.title+'・'+(a.kind===3?'回顧':['呈現','練習','產出'][a.kind]),phaseId:x.id,minutes:a.minutes},
   questions:[{prompt:'你週末想去哪裡？',answer:'我想去公園。'}],
   lines:[{sp:x.id==='ppp-dialog'?'小美':'A',zh:x.id==='ppp-form'?'天氣好[[的話]]，我想去爬山。':'天氣好的話，我想去爬山。',py:'Tiānqì hǎo dehuà, wǒ xiǎng qù páshān.',tr:'If the weather is good, I want to hike.'}],vocab:[{w:'爬山',py:'páshān',tr:'hike'}],
   cx:x.id==='ppp-form'?'[條件] ＋ [[的話]] ， [做法]':''
  })));
  unit={...unit,title:'週末計畫',source:'天氣好的話，我想去陽明山爬山。我們早上九點在捷運站見面。',tbcl:'3',level:'A2',sourceChecked:true,goals,minutes:100,goal:goals[0],method:'溝通型',slides,study:[],exam:[]};
  planOK=true;syncHeader(true);renderItems();prepShow(4,false);drawDeck();
 });
 await page.locator('#slide-viewer').waitFor();
 assert.equal(await page.locator('#slide-viewer').getAttribute('data-outline-width'),'wide');
 if(viewport.width>=1280){
  const stageW=await page.locator('#slide-stage').evaluate(el=>el.getBoundingClientRect().width);
  assert.ok(stageW>720,'formal stage should stay wide, got '+stageW);
 }
 assert.equal(await page.locator('#slide-stage .book-audit').count(),0);
 assert.equal(await page.locator('#slide-stage').innerText().then(t=>t.includes('核對教材與提問用字')||t.includes('生成這一階段的延伸練習')||t.includes('共同行動')),false);
 assert.equal(await page.locator('#slide-prep-verify, #slide-stage').locator('text=生成這一階段的延伸練習').count(),0);
 if(await page.locator('#slide-viewer').getAttribute('data-outline')==='collapsed')await page.locator('#slide-outline-expand').click();
 assert.equal(await page.locator('#slide-viewer').getAttribute('data-outline'),'open');
 await page.locator('.slide-module-group').first().waitFor();
 assert.match(await page.locator('#slide-thumbnails > summary').innerText(),/簡報內容架構/);
 assert.equal(await page.locator('.slide-module-group').count(),5);
 assert.match(await page.locator('#slide-thumb-list').innerText(),/詞彙 × P1 呈現/);
 await page.locator('#slide-outline-toggle').click();
 assert.equal(await page.locator('#slide-viewer').getAttribute('data-outline'),'collapsed');
 await page.locator('#slide-outline-expand').click();
 assert.equal(await page.locator('#slide-viewer').getAttribute('data-outline'),'open');
 assert.ok(await page.locator('#slide-outline-dialog[open]').isVisible());
 await page.locator('#slide-outline-toggle').click();
 assert.equal(await page.locator('#slide-viewer').getAttribute('data-outline-width'),'wide');
 await page.locator('#slide-present-toggle').click();
 const fullPreview=page.locator('#classroom-presenter');await fullPreview.waitFor();
 assert.equal(await fullPreview.locator('.classroom-shell').evaluate(el=>el.classList.contains('classroom-clean-projection')),true);
 assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('slide-presenting')),false);
 await fullPreview.locator('[data-class-close]').click();
 const beforeKey=await page.evaluate(()=>deckIndex);
 await page.locator('#slide-stage').click();
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.evaluate(()=>deckIndex),beforeKey+1);
 await page.evaluate(()=>{const input=document.createElement('input');input.id='formal-kb-input';document.body.append(input);input.focus();});
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.evaluate(()=>deckIndex),beforeKey+1);
 await page.keyboard.press('ArrowLeft');
 await page.locator('#slide-stage').click();
 await page.keyboard.press('ArrowLeft');
 assert.equal(await page.evaluate(()=>deckIndex),beforeKey);
 await page.evaluate(()=>{
  deckIndex=unit.slides.findIndex(s=>s.lessonTiming.phase==='對話與互動・呈現');
  if(deckIndex<0)deckIndex=unit.slides.findIndex(s=>s.lessonTiming.phaseId==='ppp-dialog');
  const s=unit.slides[deckIndex];
  s.lessonTiming.ruleRevision=3;
  s.lines=[{sp:'小美',zh:'本來約兩點。'},{sp:'小安',zh:'我們改約三點。'}];
  s.questions=[{prompt:'後來改成幾點？',answer:'三點。'}];
  drawDeck();
 });
 await page.locator('#preview-classroom').click();
 const preview=page.locator('#classroom-presenter');
 assert.equal(await preview.isVisible(),true);
 assert.equal(await preview.locator('.slide-line-flow').filter({hasText:'本來約兩點。'}).isVisible(),false);
 await preview.getByText('聽完再看對話',{exact:true}).click();
 assert.equal(await preview.locator('.slide-line-flow').filter({hasText:'本來約兩點。'}).isVisible(),true);
 assert.match(await preview.innerText(),/後來改成幾點？/);
 assert.equal(await preview.locator('[data-answer-content]').isVisible(),false);
 await preview.locator('[data-class-answer]').click();assert.equal(await preview.locator('[data-answer-content]').isVisible(),true);
 await preview.locator('[data-class-close]').click();
 const navToggle=page.locator('#staff-navigation-toggle');if(await navToggle.isVisible()&&await navToggle.getAttribute('aria-expanded')==='false')await navToggle.click();
 assert.equal(await page.locator('[data-staff-tab="guide"]').innerText(),'設計理念與使用說明');
 await page.locator('[data-staff-tab="tbcl"]').click();
 assert.equal(await page.locator('#staff-tbcl').isVisible(),true);
 await page.locator('[data-staff-tab="guide"]').click();
 assert.equal(await page.locator('#guide-page').isVisible(),true);
 await page.locator('[data-guide-card="loop"]').click();
 assert.match(await page.locator('#guide-card-detail').innerText(),/四合一閉環/);
 await page.locator('[data-staff-tab="deck"]').click();
 if(viewport.width>=1280){
  const ratio=await page.locator('#slide-stage').evaluate(el=>{const r=el.getBoundingClientRect();return r.height?r.width/r.height:0;});
  assert.ok(Math.abs(ratio-16/9)<0.2,'formal stage ratio '+ratio);
 }
 await page.locator('[data-slide-theme-select]').selectOption('night');
 assert.equal(await page.locator('#slide-stage').getAttribute('data-slide-theme'),'night');
 assert.equal(await page.evaluate(()=>localStorage.getItem('huayu-slide-theme')),'night');
 await page.locator('[data-slide-theme-select]').selectOption('forest');
 await page.evaluate(()=>{deckIndex=unit.slides.findIndex(s=>s.lessonTiming.phaseId==='ppp-form');drawDeck();});
 assert.equal(await page.locator('#slide-stage .cx-fixed').count()>0,true);
 assert.equal(await page.locator('#slide-stage .cx-slot').count()>0,true);
 const formLines=await page.locator('#slide-live-preview .slide-line-flow').allInnerTexts();
 assert.equal(formLines.join('').includes('……'),false);
 assert.equal(formLines.join('').includes('[條件]'),false);
 assert.match(formLines.join(''),/天氣好\s*的話/);
 assert.equal(await page.locator('#slide-live-preview').innerText().then(t=>t.includes('A：')),false);
 const stage=page.locator('#slide-stage'),boxes=()=>stage.locator('.slide-line-flow .classroom-aid-word').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect(),p=e.closest('.slide-line-flow').getBoundingClientRect();return [r.x-p.x,r.y-p.y,r.width,r.height,e.textContent]}));
 const original=await boxes();
 await page.locator('.slide-guide summary').click();
 await page.locator('[data-slide-guide-mode="py"]').selectOption('keyword');
 assert.ok(await stage.locator('.slide-line-flow .classroom-aid-top:visible').count()>0);
 const fixed=await stage.locator('.slide-line-flow [data-slide-keyword=爬山]').evaluate(el=>{const top=el.parentElement.querySelector('.classroom-aid-top[data-aid-mode=terms]');return {py:top?.textContent,above:top?.getBoundingClientRect().bottom<=el.getBoundingClientRect().top+2}});
 assert.equal(fixed.py,'páshān');assert.ok(fixed.above);assert.equal(await stage.locator('.slide-line-flow [data-aid-mode=full]').count(),0);
 assert.deepEqual(await boxes(),original);
 await page.locator('[data-slide-guide-mode="tr"]').selectOption('en');
 assert.ok(await stage.locator('.slide-line-flow [data-slide-keyword=爬山]').count()>0);assert.equal(await stage.locator('.slide-line-flow .classroom-aid-full-tr').count(),0);
 await page.locator('[data-slide-guide-mode="py"]').selectOption('none');
 await page.locator('[data-slide-guide-mode="tr"]').selectOption('none');
 await page.locator('.slide-guide summary').click();
 if(viewport.width>=1280){
  const railTitle=await page.locator('.staff-main-tabs [data-staff-tab=prepare]').evaluate(el=>{const s=getComputedStyle(el);return {text:el.textContent,wrap:s.whiteSpace,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height};});
  assert.equal(railTitle.text,'教師備課');
  assert.equal(await page.locator('nav[aria-label=教師工作台導覽]').count(),1);
  assert.ok(railTitle.height>=44&&railTitle.height<58,'rail title wrapped: '+JSON.stringify(railTitle));
 }
 await page.locator('#slide-stage').hover();
 assert.equal(await page.locator('#slide-stage').evaluate(el=>el.classList.contains('laser-on')),true);
 const tools=page.locator('#slide-teacher-tools');
 if(!await tools.evaluate(el=>el.open))await tools.locator(':scope > summary').click();
 const guide=page.locator('#slide-teacher-guide');
 assert(await guide.isVisible());
 assert.match(await guide.innerText(),/教師如何引導/);
 assert.match(await guide.innerText(),/引導語/);
 await page.locator('.slide-guide summary').click();
 await page.locator('[data-slide-guide-mode="tr"]').selectOption('en');
 const before=await page.evaluate(()=>unit.slides.length);
 await page.locator('#add-slide-module').selectOption('form');
 await page.locator('#add-slide-ppp').selectOption('產出');
 await page.locator('#add-slide-page').click();
 assert.equal(await page.evaluate(()=>unit.slides.length),before+1);
 if(!await tools.evaluate(el=>el.open))await tools.locator(':scope > summary').click();
 await page.locator('#move-slide-order-prev').click();
 if(!await tools.evaluate(el=>el.open))await tools.locator(':scope > summary').click();
 await page.locator('#delete-slide-page').click();
 assert.equal(await page.evaluate(()=>unit.slides.length),before);
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 assert.ok(overflow<=1,'formal overflow '+overflow);
 assert.deepEqual(errors,[]);
 await page.close();
}

(async()=>{
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  await run(browser,{width:1280,height:800});
  await run(browser,{width:390,height:844});
  console.log('PASS: formal full-width slide viewer, outline collapse/width, present mode, teacher tools and page add/delete/reorder.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
