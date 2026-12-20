const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../launch.html'),'utf8');
const root=path.join(__dirname,'..');
const app='https://guest-demo-upgrade.test/launch.html';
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
 if(!await page.locator('#demo-guide').evaluate(el=>el.open))await page.locator('#demo-guide summary').click();
 await page.locator('#demo-guide-tr').selectOption(on?'full':'none');
 await page.locator('#demo-guide-py').selectOption(on?'full':'none');
}
async function assertArt(page, spec){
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
 const box=await img.evaluate(el=>{
  const r=el.getBoundingClientRect(), slide=document.querySelector('#demo-slide').getBoundingClientRect();
  return {w:r.width,h:r.height,slideW:slide.width,ratio:r.height?r.width/r.height:0,radius:getComputedStyle(el).borderRadius};
 });
 assert.ok(box.w>0&&box.h>0);
 assert.ok(box.w<=box.slideW+1,'illustration wider than slide');
 assert.ok(Math.abs(box.ratio-16/9)<0.08,'illustration is not 16:9: '+box.ratio);
 assert.match(box.radius,/px/);
 await noOverflow(page);
}
async function assertLexHighlights(page, spec, assistOn){
 await page.locator('[data-key="thumb-'+spec.thumb+'"]').click();
 const slide=page.locator('#demo-slide');
 const text=await slide.innerText();
 assert.equal(text.includes('本頁詞語：'),false,'lex slide still lists 本頁詞語');
 assert.equal(await slide.locator('.demo-vocab-line').count(),0);
 if(spec.line)assert.match(text,new RegExp(spec.line.replace(/[？?]/g,'[？?]')));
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
   assert.match(text,/Zhōumò nǐ xiǎng qù nǎlǐ\? Nǐ huì chūmén ma\?/);
   assert.match(text,/Where do you want to go this weekend\? Will you go out\?/);
  }
 }else{
  assert.equal(await slide.locator('.demo-slide-line .demo-aid-py:not([hidden])').count(),0);
  assert.equal(await slide.locator('.demo-slide-line .demo-aid-en:not([hidden])').count(),0);
 }
 const lineText=await slide.locator('.demo-slide-line').allInnerTexts();
 for(const word of spec.vocab){
  const joined=lineText.join('');
  const hits=joined.split(word).length-1;
  assert.ok(hits>=1, word+' missing from lex sentences');
 }
 await noOverflow(page);
}
async function runViewport(browser, viewport){
 const {page,errors,writes}=await open(browser,viewport);
 assert.match(await page.locator('.demo-module-nav').innerText(),/情境詞彙/);
 assert.equal(await page.locator('.demo-module-group').count(),5);
 await noOverflow(page);

 const guide=page.locator('#demo-teacher-guide');
 assert.equal(await guide.evaluate(el=>el.open),false);
 await guide.locator('summary').click();
 assert.equal(await guide.evaluate(el=>el.open),true);
 assert.match(await guide.innerText(),/引導語/);
 assert.match(await guide.innerText(),/分鐘/);
 await guide.locator('summary').click();
 assert.equal(await guide.evaluate(el=>el.open),false);

 for(const spec of ART)await assertArt(page,spec);
 await page.locator('[data-key="thumb-0"]').click();

 await setAssist(page,true);
 assert.equal(await page.locator('.demo-aid-en:not([hidden])').count()>0,true);
 assert.equal(await page.locator('.demo-aid-py:not([hidden])').count()>0,true);
 await noOverflow(page);
 for(const spec of LEX)await assertLexHighlights(page,spec,true);
 await setAssist(page,false);
 for(const spec of LEX)await assertLexHighlights(page,spec,false);
 await page.locator('[data-key="thumb-0"]').click();
 assert.match(await page.locator('#demo-slide').innerText(),/週末你想去哪裡？你會出門嗎？/);
 await setAssist(page,true);
 assert.match(await page.locator('#demo-slide').innerText(),/Zhōumò nǐ xiǎng qù nǎlǐ\? Nǐ huì chūmén ma\?/);
 assert.match(await page.locator('#demo-slide').innerText(),/Where do you want to go this weekend\? Will you go out\?/);
 await setAssist(page,false);

 const before=await page.locator('.demo-module-pages button').count();
 await page.locator('[data-key="slide-add"]').click();
 assert.equal(await page.locator('.demo-module-pages button').count(),before+1);
 await page.locator('[data-key="slide-move-prev"]').click();
 await page.locator('[data-key="slide-delete"]').click();
 assert.equal(await page.locator('.demo-module-pages button').count(),before);
 await page.locator('[data-key="slide-reset"]').click();
 assert.equal(await page.locator('.demo-module-pages button').count(),before);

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
 assert.match(await page.locator('#demo-stage').innerText(),/20 題/);
 await page.locator('[data-key="exam-start"]').click();
 assert.match(await page.locator('#demo-stage').innerText(),/第 1／20 題/);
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
  console.log('PASS: guest demo illustrations, inline vocab highlights, language assist, modules, teacher guide, page CRUD, task-card timer, study path, Band A 20 items, no overflow, no backend writes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
