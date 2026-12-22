const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8');
const root=path.join(__dirname,'..');
const pdf=path.join(__dirname,'fixtures/tbcl4-modern-society-tech.pdf');
const app='https://tbcl4-pdf-flow.test/launch.html';
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/usr/bin/google-chrome';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const VOCAB=['科技','成為','缺少','不論','便利','隨著','依賴','獲得','資訊','教學','影片','甚至','解決','思考','弱','其次','價格','負擔','經濟','升級','造成','資源','浪費','挑戰','因此','保持','並','合理','適應','變化'];
const localPdfjs=process.env.HUAYU_TEST_PDFJS_DIR||'';
const MIME={'.webp':'image/webp','.js':'application/javascript','.css':'text/css','.json':'application/json','.pdf':'application/pdf'};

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
 await page.route('**/*',async r=>{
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
 assert.match(await page.locator('#slide-thumb-list').innerText(),/情境詞彙/);
 assert.match(await page.locator('#slide-thumb-list').innerText(),/Can-do 回顧/);
 const slideCount=await page.evaluate(()=>unit.slides.length);
 assert.ok(slideCount>=13,'slides should cover five modules without a hard page cap, got '+slideCount);
 await page.locator('#slide-outline-toggle').click();
 assert.equal(await page.locator('#slide-viewer').getAttribute('data-outline'),'collapsed');
 await page.locator('#slide-outline-expand').click();
 await page.locator('#slide-outline-wide').click();
 await page.locator('#slide-present-toggle').click();
 assert.equal(await page.locator('#slide-viewer').evaluate(el=>el.classList.contains('deck-present')),true);
 await page.locator('#slide-present-toggle').click();
 const before=await page.evaluate(()=>deckIndex);
 await page.locator('#slide-stage').click();
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.evaluate(()=>deckIndex),before+1);
 await page.locator('#slide-stage').click();
 await page.keyboard.press('ArrowLeft');
 const tools=page.locator('#slide-teacher-tools');
 if(!await tools.evaluate(el=>el.open))await tools.locator(':scope > summary').click();
 const guide=page.locator('#slide-teacher-guide');
 if(await guide.count()){await guide.locator('summary').click();assert.match(await guide.innerText(),/引導語|帶讀|本頁/);}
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
 await page.locator('#guide-card-detail button').click();
 assert.equal(await page.locator('#staff-tbcl').isVisible(),true);
 await page.locator('[data-staff-tab="guide"]').click();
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
