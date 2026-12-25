const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../launch.html'),'utf8');
const root=path.join(__dirname,'..');
const app='https://guest-demo-upgrade.test/launch.html?legacy-demo=1';
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/usr/bin/google-chrome';
const ART=[
 {thumb:0,src:'assets/demo/demo-vocab-1.webp',alt:'窗邊'},
 {thumb:1,src:'assets/demo/demo-vocab-2.webp',alt:'山路'},
 {thumb:4,src:'assets/demo/demo-grammar-1.webp',alt:'下雨'},
 {thumb:7,src:'assets/demo/demo-dialogue-1.webp',alt:'捷運站'},
 {thumb:10,src:'assets/demo/demo-text-1.webp',alt:'週末安排'}
];
const LEX=[
 {thumb:0,vocab:['週末','天氣','出門'],line:'週末你想去哪裡？你會出門嗎？'},
 {thumb:1,vocab:['爬山','晴天','出門','天氣']},
 {thumb:2,vocab:['爬山','捷運','雨傘','夜市']},
 {thumb:3,vocab:['夜市','小吃','捷運','爬山']}
];
const MIME={'.webp':'image/webp','.js':'application/javascript','.css':'text/css','.json':'application/json'};

function localFile(urlPath){
 const rel=decodeURIComponent(urlPath.replace(/^\//,''));
 const file=path.normalize(path.join(root,rel));
 if(!file.startsWith(root+path.sep) && file!==root)return null;
 return fs.existsSync(file)&&fs.statSync(file).isFile()?file:null;
}

async function open(browser, viewport){
 const page=await browser.newPage({viewport});
 const errors=[], writes=[];
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('dialog',d=>d.accept());
 await page.route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url());
  if(u.href===app||u.href===app+'#guest-demo')return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(u.hostname.endsWith('.supabase.co')||/\/(rest|auth|functions)\//.test(u.pathname)){writes.push(q.method()+' '+u.pathname);return r.fulfill({status:599,body:'blocked'});}
  if(u.origin===new URL(app).origin){
   const file=localFile(u.pathname);
   if(file)return r.fulfill({body:fs.readFileSync(file),contentType:MIME[path.extname(file)]||'application/octet-stream'});
  }
  return r.fulfill({status:404,body:''});
 });
 await page.goto(app+'#guest-demo');
 await page.locator('#demo-stage').waitFor();
 return {page,errors,writes};
}
async function noOverflow(page){
 const gap=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 assert.ok(gap<=1,'horizontal overflow '+gap+' at '+JSON.stringify(page.viewportSize()));
}
async function setAssist(page, on){
 await page.locator('#demo-guide-tr').selectOption(on?'full':'none');
 await page.locator('#demo-guide-py').selectOption(on?'full':'none');
}
async function openTools(page){
 const tools=page.locator('#demo-slide-tools');
 if(!await tools.evaluate(el=>el.open))await tools.locator(':scope > summary').click();
}
async function ensureOutline(page){
 if(await page.locator('.deck-viewer').getAttribute('data-outline')==='collapsed')await page.locator('[data-key="outline-toggle"]').click();
}
async function assertArt(page, spec){
 await ensureOutline(page);
 await page.locator('[data-key="thumb-'+spec.thumb+'"]').click();
 const img=page.locator('#demo-slide img.demo-slide-art');
 await img.waitFor();
 assert.equal(await img.getAttribute('src'),spec.src);
 const alt=await img.getAttribute('alt')||'';
 assert.ok(alt.length>=8, 'illustration alt should be descriptive');
 assert.match(alt, new RegExp(spec.alt));
 await page.waitForFunction(()=>{
  const el=document.querySelector('#demo-slide img.demo-slide-art');
  return Boolean(el&&el.complete&&el.naturalWidth>0);
 });
 const layout=await page.evaluate(()=>{
  const stage=document.querySelector('#demo-slide').getBoundingClientRect();
  const body=document.querySelector('#demo-slide .deck-stage-body');
  const img=document.querySelector('#demo-slide img.demo-slide-art').getBoundingClientRect();
  return {ratio:stage.height?stage.width/stage.height:0,hasArt:body.classList.contains('has-art'),imgW:img.width,stageW:stage.width};
 });
 assert.ok(layout.imgW>0&&layout.imgW<=layout.stageW+1);
 if(page.viewportSize().width>=1280)assert.ok(layout.stageW>640,'desktop stage should stay wide');
 assert.equal(layout.hasArt,true);
 await noOverflow(page);
}
// Read the rendered Chinese base text, independent of Chromium/OS line breaks
// around positioned language aids. Visibility and aid placement are tested separately.
async function visibleSlideChinese(page, area='.demo-slide-line'){
 return page.locator('#demo-slide '+area+' .classroom-aid-zh:visible').evaluateAll(lines=>
  lines.map(line=>{const base=line.cloneNode(true);base.querySelectorAll('[data-aid],rt,rp').forEach(a=>a.remove());return base.textContent;}).join(' '));
}
async function assertLexHighlights(page, spec, assistOn){
 await ensureOutline(page);
 await page.locator('[data-key="thumb-'+spec.thumb+'"]').click();
 const slide=page.locator('#demo-slide');
 const text=await slide.innerText();
 const base=await visibleSlideChinese(page);
 assert.equal(text.includes('本頁詞語：'),false,'lex slide still lists 本頁詞語');
 assert.equal(await slide.locator('.demo-vocab-line').count(),0);
 if(spec.line)assert.match(base,new RegExp(spec.line.replace(/[？?]/g,'[？?]')));
 for(const word of spec.vocab){
  const marks=slide.locator('.demo-slide-line .demo-vocab-hl',{hasText:word});
  assert.ok(await marks.count()>0, word+' is not highlighted in the sentence');
  const marked=await marks.allInnerTexts();
  assert.ok(marked.every(t=>t.replace(/\s+/g,'')===word), word+' highlight duplicated or altered: '+marked.join('|'));
 }
 if(assistOn){
  assert.equal(await slide.locator('.demo-slide-line .demo-aid-py:not([hidden])').count()>0,true);
  assert.equal(await slide.locator('.demo-slide-line .demo-aid-en:not([hidden])').count()>0,true);
  if(spec.line){
   assert.match((await slide.locator('.demo-slide-line .classroom-aid-top[data-aid-mode=full]:visible').allTextContents()).join('').replace(/\s+/g,''),/ZhōumònǐxiǎngqùnǎlǐNǐhuìchūménma/i);
   assert.match(text,/Where do you want to go this weekend\? Will you go out\?/);
  }
 }else{
  assert.equal(await slide.locator('.demo-slide-line .demo-aid-py:not([hidden])').count(),0);
  assert.equal(await slide.locator('.demo-slide-line .demo-aid-en:not([hidden])').count(),0);
 }
 await noOverflow(page);
}
async function runViewport(browser, viewport){
 const {page,errors,writes}=await open(browser,viewport);
 await ensureOutline(page);
 assert.match(await page.locator('.demo-module-nav').innerText(),/情境詞彙/);
 assert.equal(await page.locator('.demo-module-group').count(),5);
 assert.equal(await page.locator('#demo-stage').innerText().then(t=>t.includes('這是完整課堂簡報：可依五大模塊翻頁')),false);
 assert.equal(await page.locator('#demo-tab-guide').innerText(),'設計理念與使用說明');
 assert.equal(await page.locator('#demo-guide-banner').isVisible(),true);
 if(viewport.width>=1280){
  const first=await page.evaluate(()=>{
   const slide=document.querySelector('#demo-slide')?.getBoundingClientRect();
   const img=document.querySelector('#demo-slide img.demo-slide-art')?.getBoundingClientRect();
   return {slideBottom:slide?slide.bottom:9999,imgH:img?img.height:0,imgBottom:img?img.bottom:9999};
  });
  assert.ok(first.slideBottom<=802,'first screen slide clipped at '+first.slideBottom);
  assert.ok(first.imgH>40&&first.imgBottom<=802,'first screen illustration clipped');
 }
 const firstText=await page.locator('#demo-slide').innerText();
 assert.equal(firstText.includes('任務'),false);
 assert.equal(firstText.includes('共同行動'),false);
 assert.equal(await page.locator('#demo-slide .demo-task').count(),0);
 assert.equal(await visibleSlideChinese(page,'.slide-guide-q'),'他們在看什麼？天氣怎麼樣？');
 await page.locator('#demo-slide').click();
 await page.keyboard.press('ArrowRight');
 assert.equal(await visibleSlideChinese(page,'h3'),'天氣好的話，去爬山');
 await page.locator('#demo-guide-py').focus();
 await page.keyboard.press('ArrowRight');
 assert.equal(await visibleSlideChinese(page,'h3'),'天氣好的話，去爬山');
 await page.keyboard.press('ArrowLeft');
 await page.locator('#demo-slide').click();
 await page.keyboard.press('ArrowLeft');
 assert.match(await visibleSlideChinese(page),/週末你想去哪裡？你會出門嗎？/);
 await noOverflow(page);

 await ensureOutline(page);
 await page.locator('[data-key="outline-toggle"]').click();
 assert.equal(await page.locator('.deck-viewer').getAttribute('data-outline'),'collapsed');
 await page.locator('[data-key="outline-toggle"]').click();
 assert.equal(await page.locator('.deck-viewer').getAttribute('data-outline'),'open');
 await page.locator('[data-key="outline-wide"]').click();
 assert.equal(await page.locator('.deck-viewer').getAttribute('data-outline-width'),'wide');
 await page.locator('[data-key="outline-narrow"]').click();
 assert.equal(await page.locator('.deck-viewer').getAttribute('data-outline-width'),'narrow');
 await page.locator('[data-key="outline-mid"]').click();
 await page.locator('[data-key="present-toggle"]').click();
 assert.equal(await page.locator('.deck-viewer').evaluate(el=>el.classList.contains('deck-present')),true);
 await page.locator('[data-key="present-toggle"]').click();

 await openTools(page);
 const guide=page.locator('#demo-teacher-guide');
 assert.equal(await guide.evaluate(el=>el.open),false);
 await guide.locator('summary').click();
 assert.equal(await guide.evaluate(el=>el.open),true);
 assert.match(await guide.innerText(),/引導語/);
 await guide.locator('summary').click();

 for(const spec of ART)await assertArt(page,spec);
 await ensureOutline(page);
 await page.locator('[data-key="thumb-0"]').click();

 await page.locator('[data-key="thumb-4"]').click();
 const stage=page.locator('#demo-slide');
 const rects=()=>stage.locator('.classroom-aid-word').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,e.textContent]}));
 const baseRects=await rects();
 await page.locator('#demo-guide-py').selectOption('keyword');
 assert.ok(await stage.locator('.classroom-aid-top[data-aid-mode=terms]:visible').count()>0);
 assert.equal(await stage.locator('.classroom-aid-top[data-aid-mode=full]:visible').count(),0);
 await page.locator('#demo-guide-py').selectOption('full');
 const aligned=await stage.locator('.classroom-aid-top[data-aid-mode=full]:visible').evaluateAll(es=>es.map(e=>{const base=e.parentElement.querySelector('.classroom-aid-word'),a=e.getBoundingClientRect(),b=base.getBoundingClientRect();return {py:e.textContent,zh:base.textContent,above:a.bottom<=b.top+2,inside:a.left>=b.left-2&&a.right<=b.right+2};}));
 assert.ok(aligned.some(x=>x.zh==='下雨'&&x.py.toLowerCase()==='xiàyǔ'));
 assert.ok(aligned.some(x=>x.zh==='的話'&&x.py==='dehuà'));
 assert.ok(aligned.every(x=>x.above&&x.inside),JSON.stringify(aligned));
 assert.deepEqual(await rects(),baseRects,'Chinese geometry must not shift when pinyin toggles');
 await page.locator('#demo-guide-tr').selectOption('keyword');
 assert.ok(await stage.locator('.classroom-aid-under:visible').count()>0);
 assert.equal(await stage.locator('.classroom-aid-full-tr:visible').count(),0);
 await page.locator('#demo-guide-tr').selectOption('full');
 assert.ok(await stage.locator('.classroom-aid-full-tr:visible').count()>0);
 assert.equal(await stage.locator('.classroom-aid-under:visible').count(),0);
 await noOverflow(page);
 await setAssist(page,true);
 assert.equal(await page.locator('.demo-aid-en:not([hidden])').count()>0,true);
 assert.equal(await page.locator('.demo-aid-py:not([hidden])').count()>0,true);
 await noOverflow(page);
 for(const spec of LEX)await assertLexHighlights(page,spec,true);
 await setAssist(page,false);
 for(const spec of LEX)await assertLexHighlights(page,spec,false);
 await ensureOutline(page);
 await page.locator('[data-key="thumb-0"]').click();
 assert.match(await visibleSlideChinese(page),/週末你想去哪裡？你會出門嗎？/);
 assert.equal(await page.locator('#demo-slide .demo-slide-line').first().isVisible(),true);
 await setAssist(page,true);
 assert.match((await page.locator('#demo-slide .demo-slide-line .classroom-aid-top[data-aid-mode=full]:visible').allTextContents()).join('').replace(/\s+/g,''),/ZhōumònǐxiǎngqùnǎlǐNǐhuìchūménma/i);
 assert.match(await page.locator('#demo-slide').innerText(),/Where do you want to go this weekend\? Will you go out\?/);
 await setAssist(page,false);

 await openTools(page);
 const before=await page.locator('.demo-module-pages button').count();
 await page.locator('[data-key="slide-add"]').click();
 assert.equal(await page.locator('.demo-module-pages button').count(),before+1);
 await openTools(page);
 await page.locator('[data-key="slide-move-prev"]').click();
 await openTools(page);
 await page.locator('[data-key="slide-delete"]').click();
 assert.equal(await page.locator('.demo-module-pages button').count(),before);
 await openTools(page);
 await page.locator('[data-key="slide-reset"]').click();
 assert.equal(await page.locator('.demo-module-pages button').count(),before);

 await ensureOutline(page);
 await page.locator('[data-key="thumb-4"]').click();
 assert.equal(await page.locator('#demo-slide .cx-fixed').count()>0,true);
 assert.equal(await page.locator('#demo-slide .cx-slot').count()>0,true);
 const formLines=await page.locator('#demo-slide .demo-slide-line').allInnerTexts();
 assert.equal(formLines.join('').includes('……'),false);
 assert.equal(formLines.join('').includes('[條件]'),false);
 assert.match(formLines.join(''),/天氣好\s*的話/);
 assert.equal((await page.locator('#demo-slide').innerText()).includes('比較這兩句'),false);
 await page.locator('[data-key="theme-select"]').selectOption('paper');
 assert.equal(await page.locator('#demo-slide').getAttribute('data-slide-theme'),'paper');
 await page.locator('[data-key="theme-select"]').selectOption('forest');
 await page.locator('#demo-slide').hover();
 assert.equal(await page.locator('#demo-slide').evaluate(el=>el.classList.contains('laser-on')),true);
 await page.locator('[data-key="thumb-3"]').click();
 await page.locator('#demo-task-card > summary').click();
 assert.equal(await page.locator('#demo-task-card').evaluate(el=>el.open),true);
 await page.locator('[data-key="task-timer-0"]').click();
 await page.waitForFunction(()=>/倒數中/.test(document.querySelector('[data-demo-timer="0"]')?.textContent||''));
 const first=await page.locator('[data-demo-timer="0"]').innerText();
 await page.waitForFunction(prev=>document.querySelector('[data-demo-timer="0"]')?.textContent!==prev, first, {timeout:4000});
 await page.locator('[data-key="task-pause-0"]').click();
 assert.match(await page.locator('[data-demo-timer="0"]').innerText(),/已暫停/);
 await page.locator('[data-key="task-reset-0"]').click();
 assert.match(await page.locator('[data-demo-timer="0"]').innerText(),/尚未開始/);
 await page.locator('[data-demo-extension] summary').click();
 assert.match(await page.locator('[data-demo-extension]').innerText(),/如果天氣不好/);

 await page.locator('#demo-tab-study').click();
 if(await page.locator('.study-viewer').getAttribute('data-outline')==='collapsed')await page.locator('[data-key="study-outline-toggle"]').click();
 assert.equal(await page.locator('.demo-study-steps button').count(),4);
 await page.locator('[data-key="study-dialogue"]').click();
 assert.match(await page.locator('#demo-stage').innerText(),/跟讀提示/);
 await page.locator('[data-key="study-complete"]').click();
 assert.equal(await page.locator('[data-key="study-vocab"]').count()>0,true);
 await page.locator('[data-key="study-vocab"]').click();
 assert.equal(await page.locator('.demo-flash').count(),1);
 await page.locator('[data-key="study-grammar"]').click();
 await page.locator('[data-key="gc0-0"]').click();
 await page.locator('[data-key="gc1-1"]').click();
 assert.match(await page.locator('#demo-stage').innerText(),/答對了/);
 await page.locator('[data-key="study-practice"]').click();
 assert.equal(await page.locator('.demo-flash').count(),0);
 assert.match(await page.locator('#demo-stage').innerText(),/情境遷移任務/);
 await page.locator('[data-key="transfer-a"]').fill('我想去夜市。');
 await page.locator('[data-key="transfer-check-0"]').check();
 await noOverflow(page);

 await page.locator('#demo-tab-exam').click();
 assert.equal(await page.locator('#demo-guide').isHidden(),true);
 assert.match(await page.locator('#demo-stage').innerText(),/20 題/);
 await page.locator('[data-key="exam-start"]').click();
 assert.match(await page.locator('#demo-stage').innerText(),/第 1／20 題/);
 assert.equal(await page.locator('#demo-stage .demo-aid').count(),0);
 await noOverflow(page);

 await page.locator('#demo-tab-tbcl').click();
 assert.equal(await page.locator('#demo-guide').isHidden(),true);
 assert.match(await page.locator('#demo-tbcl').innerText(),/本課 TBCL 詞彙分級分布/);
 assert.match(await page.locator('[data-demo-recurrence]').innerText(),/詞彙複現熱圖/);
 assert.match(await page.locator('[data-demo-recurrence]').innerText(),/語法點複現熱圖/);
 await page.locator('[data-key="recurrence-w-0-slides"]').click();
 assert.match(await page.locator('#demo-recurrence-evidence').innerText(),/簡報第.*爬山/s);
 await page.locator('[data-key="recurrence-g-1-exam"]').click();
 assert.match(await page.locator('#demo-recurrence-evidence').innerText(),/評量第.*還是/s);
 await noOverflow(page);

 assert.match(await page.locator('#demo-tbcl').innerText(),/四大能力與 Can-do 達標分析/);
 await page.locator('[data-key="tbcl-level-3"]').click();
 assert.match(await page.locator('#demo-tbcl-words').innerText(),/爬山/);
 const beforeRate=await page.locator('[data-cando-rate="vocab"]').innerText();
 await page.locator('#demo-tab-exam').click();
 assert.equal(await page.locator('#demo-guide').isHidden(),true);
 await page.locator('[data-key="q0-1"]').click();
 await page.locator('#demo-tab-tbcl').click();
 const afterRate=await page.locator('[data-cando-rate="vocab"]').innerText();
 assert.notEqual(afterRate,beforeRate);
 await page.locator('[data-key="tbcl-slide-0"]').click();
 assert.equal(await page.locator('#demo-tab-deck').getAttribute('aria-selected'),'true');
 await page.locator('#demo-tab-tbcl').click();
 await page.locator('[data-key="tbcl-study-0"]').click();
 assert.equal(await page.locator('#demo-tab-study').getAttribute('aria-selected'),'true');

 await page.locator('#demo-tab-exam').click();
 if(await page.locator('[data-key="exam-start"]').count())await page.locator('[data-key="exam-start"]').click();
 while(await page.locator('[data-key="exam-prev"]').isEnabled())await page.locator('[data-key="exam-prev"]').click();
 for(let i=0;i<20;i++){
  if(await page.locator('[data-key="speak-answer"]').count())await page.locator('[data-key="speak-answer"]').fill('這個週末天氣好的話，我想去爬山。下雨的話，我們還是去看電影。');
  else await page.locator('.demo-options button').nth(1).click();
  if(i<19)await page.locator('[data-key="exam-next"]').click();
 }
 await page.locator('[data-key="exam-review"]').click();
 await page.locator('[data-key="exam-submit"]').click();
 assert.match(await page.locator('#demo-stage').innerText(),/成績/);
 await page.locator('[data-key="exam-to-tbcl"]').click();
 assert.equal(await page.locator('#demo-tab-tbcl').getAttribute('aria-selected'),'true');

 await page.locator('#demo-guide-banner-go').click();
 assert.equal(await page.locator('#demo-tab-guide').getAttribute('aria-selected'),'true');
 assert.equal(await page.locator('#demo-guide').isHidden(),true);
 await page.locator('[data-guide-card="loop"]').click();
 assert.match(await page.locator('#guide-card-detail').innerText(),/四合一閉環/);
 assert.equal(await page.locator('[data-guide-module]').count(),4);
 assert.equal(await page.locator('[data-guide-module="cando"]').count(),0);
 assert.match(await page.locator('#guide-idea').innerText(),/課末回顧 Can-do/);
 for(const [id,expected] of [['lex',/詞組或簡單句/],['form',/一至兩個/],['dialog',/教師演 B、學生演 A/],['text',/原課文的相關段落來回應/]]){
  const button=page.locator('[data-guide-module="'+id+'"]');
  await button.click();
  assert.equal(await button.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#guide-module-detail li').count(),3);
  assert.match(await page.locator('#guide-module-detail').innerText(),expected);
  await noOverflow(page);
 }
 await page.locator('[data-guide-node="review"]').click();
 await page.locator('[data-key="guide-go-exam"]').click();
 assert.equal(await page.locator('#demo-tab-exam').getAttribute('aria-selected'),'true');
 await page.locator('#demo-tab-guide').click();
 await page.locator('[data-guide-view="howto"]').click();
 assert.equal(await page.locator('#guide-howto svg').count(),1);
 await page.locator('[data-guide-role="student"]').click();
 assert.equal(await page.locator('[data-guide-unit="import"]').count(),0);
 await page.locator('[data-guide-unit="study"]').click();
 await page.locator('[data-key="guide-go-study"]').click();
 assert.equal(await page.locator('#demo-tab-study').getAttribute('aria-selected'),'true');
 await page.locator('#demo-tab-guide').click();
 await page.locator('#demo-guide-banner-close').click();
 assert.equal(await page.locator('#demo-guide-banner').isHidden(),true);
 await noOverflow(page);
 assert.deepEqual(errors,[]);
 assert.deepEqual(writes,[]);
 await page.close();
}

(async()=>{
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  await runViewport(browser,{width:1280,height:800});
  await runViewport(browser,{width:390,height:844});
  console.log('PASS: guest demo viewer, illustrations, inline vocab, study, exam without aids, TBCL analysis linkage, no overflow, no backend writes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
