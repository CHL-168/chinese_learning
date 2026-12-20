const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../launch.html'),'utf8');
const app='https://guest-demo-upgrade.test/launch.html';
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/usr/bin/google-chrome';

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

 if(!await page.locator('#demo-guide').evaluate(el=>el.open))await page.locator('#demo-guide summary').click();
 await page.locator('#demo-guide-tr').selectOption('full');
 assert.equal(await page.locator('.demo-aid-en:not([hidden])').count()>0,true);
 await page.locator('#demo-guide-py').selectOption('full');
 assert.equal(await page.locator('.demo-aid-py:not([hidden])').count()>0,true);
 await noOverflow(page);
 await page.locator('#demo-guide-tr').selectOption('none');
 await page.locator('#demo-guide-py').selectOption('none');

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
  console.log('PASS: guest demo modules, teacher guide, language assist, page CRUD, task-card timer, study path, Band A 20 items, no overflow, no backend writes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
