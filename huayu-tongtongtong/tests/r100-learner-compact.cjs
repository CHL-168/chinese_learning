// R100: public lesson runtime, five UI locales at four sizes. No real backend writes.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),site='https://r100-learner.test/',mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg'};
const expected={
 'zh-Hant':['學習 · 本組生詞','教材例句','練習 · 自己答完，再看參考說法','自評與下一段','本段生詞'],
 en:['Learn · New words in this section','Textbook examples','Practice · Answer first, then see the sample','Self-check and next section','New words in this section'],
 vi:['Học · Từ mới trong phần này','Ví dụ trong tài liệu','Luyện tập · Tự trả lời rồi xem mẫu','Tự đánh giá và phần tiếp theo','Từ mới trong phần này'],
 id:['Belajar · Kosakata baru bagian ini','Contoh kalimat materi','Latihan · Jawab dulu, lalu lihat contoh','Penilaian diri dan bagian berikutnya','Kosakata baru bagian ini'],
 ja:['学習 · この部分の新出語','教材の例文','練習 · 答えてから回答例を見る','自己評価と次の部分','この部分の新出語']
};
const raw=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json')));
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox']});try{
 for(const width of [360,390,430,820]){const p=await b.newPage({viewport:{width,height:844}}),errors=[],writes=[],remote=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',async r=>{const u=new URL(r.request().url());if(r.request().method()!=='GET'){writes.push(u.pathname);return r.abort()}if(u.origin!==new URL(site).origin){remote.push(u.pathname);return r.abort()}const f=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404});return r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||'application/octet-stream'});});await p.goto(site+'launch.html#guest-demo');await p.locator('#public-b1-study').waitFor();
 for(const locale of ['en','vi','id','ja','zh-Hant']){await p.locator('#aom-interface-language').selectOption(locale);await p.locator('#public-b1-study').click();await p.locator('[data-journey-module=vocabulary]').click();const d=p.locator('.j-step-dialog[open]'),picker=d.locator('.j-step-top select[data-study-gloss-sync]'),phase=d.locator('.j-phase'),screen=d.locator('.j-screen:not([hidden])');await d.waitFor();await picker.waitFor();
  const box=await picker.evaluate(s=>{const x=s.getBoundingClientRect(),m=s.closest('.j-step-top').querySelector('.j-step-meter').getBoundingClientRect(),pt=document.elementFromPoint(x.left+x.width/2,x.top+x.height/2);return {hit:pt===s||s.contains(pt),bottom:x.bottom,next:m.top,width:x.width,height:x.height,left:x.left,right:x.right,wrap:getComputedStyle(s.closest('.j-bar')).flexWrap,aria:s.getAttribute('aria-label')}});assert(box.hit&&box.bottom<=box.next&&box.width>=100&&box.left>=0&&box.right<=width&&box.aria,JSON.stringify({width,locale,box}));assert.equal(box.wrap,width<=410?'nowrap':'wrap');if(width<=410)assert(box.height>=26);
  // Trial checks the actual pointer is unobstructed, then select a different meaning language.
  await picker.click({trial:true});await picker.selectOption('id');assert.equal(await picker.inputValue(),'id');await picker.selectOption('en');assert.equal(await picker.inputValue(),'en');
  await d.locator('[data-journey-screen-next]').click();await p.waitForFunction(value=>document.querySelector('.j-step-dialog .j-phase')?.textContent===value,expected[locale][0]);assert.equal(await screen.locator('[data-journey-examples-open]').innerText(),expected[locale][1]);
  await screen.locator('[data-journey-examples-open]').click();const ref=d.locator('[data-journey-source-screen]');await ref.waitFor();assert.equal(await ref.locator('[data-journey-example-audio]').count(),4);await ref.locator('[data-journey-reference-back]').click();
  for(let i=0;i<6;i++){await d.locator('[data-journey-screen-next]').click();}await p.waitForFunction(value=>document.querySelector('.j-step-dialog .j-phase')?.textContent===value,expected[locale][2]);
  // The two legacy labels use exact scoped rows. Verify real localization engine
  // on rendered equivalents, not broad substitution of Chinese lesson text.
  const labels=await p.evaluate(()=>{const root=document.querySelector('#study-journey'),c=document.createElement('div');c.className='j-chunk';const h=document.createElement('h3');h.textContent='本段生詞';const tag=document.createElement('span');tag.className='j-step-tag';tag.textContent='04 · 自評與下一段';c.append(h,tag);root.append(c);return true});assert(labels);
  const testTag=p.locator('#study-journey > .j-chunk .j-step-tag'),testHead=p.locator('#study-journey > .j-chunk > h3');await p.waitForFunction(v=>document.querySelector('#study-journey > .j-chunk .j-step-tag')?.textContent==='04 · '+v,expected[locale][3]);assert.equal(await testHead.innerText(),expected[locale][4]);await testTag.evaluate(x=>x.parentElement.remove());
  const original=await p.evaluate(()=>publicB1Guest.reader.lines.map(x=>x.zh));assert.deepEqual(original,raw.reader.lines.map(x=>x.zh));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await d.locator('[data-journey-home]').click();await p.locator('#teacher-preview-exit').click();
 }
 assert.deepEqual(writes,[]);assert.deepEqual(remote,[]);assert.deepEqual(errors,[]);console.log('PASS R100 learner compact toolbar and five-language UI',width);await p.close()}
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
