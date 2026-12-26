const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),site='https://classroom-dec26.test/',lesson=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json'),'utf8'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.svg':'image/svg+xml'};
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
async function run(browser,size){
 const p=await browser.newPage({viewport:size}),errors=[],remote=[],posts=[];
 p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.origin!==new URL(site).origin){remote.push(u.origin);return r.abort();}if(req.method()!=='GET'){posts.push(u.pathname);return r.abort();}const f=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});return r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||'application/octet-stream'});});
 await p.goto(site+'launch.html#guest-demo');await p.locator('#public-b1-deck').waitFor();assert.equal(await p.getByText('本示範的暖身教室對照圖為公開版本重新繪製。',{exact:false}).count(),0);
 await p.locator('#public-b1-deck').click();const d=p.locator('#classroom-presenter');await d.waitFor();assert.equal(await d.getAttribute('aria-label'),'課堂簡報');assert.equal(await d.locator('[data-class-prev]').innerText(),'上頁');assert.equal(await d.locator('[data-class-next]').innerText(),'下頁');
 assert.equal(await d.locator('.classroom-slide nav,.classroom-slide .slide-guide,.classroom-slide .classroom-projection-live').count(),0);
 await d.locator('[data-class-full]').click();await p.waitForFunction(()=>document.querySelector('.classroom-shell').classList.contains('classroom-clean-projection'));assert.equal(await d.locator('#classroom-teacher-tools').isVisible(),false);
 await d.locator('[data-class-full]').click();await p.waitForFunction(()=>!document.querySelector('.classroom-shell').classList.contains('classroom-clean-projection'));
 const result=await p.evaluate(async ()=>{
  const modal=document.querySelector('#classroom-presenter'),shell=modal.querySelector('.classroom-shell'),slide=modal.querySelector('.classroom-slide'),footer=modal.querySelector('.classroom-screen-nav'),stage=modal.querySelector('.classroom-stage'),jump=modal.querySelector('[data-class-jump]'),next=modal.querySelector('[data-class-next]');
  const failures=[],stats={slides:0,images:0,screens:0,reveals:0,questions:0,answers:0,exampleRows:0,grammarRows:0,maxFallback:0,maxPages:0};
  const tick=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const wait=async (pred,what)=>{for(let k=0;k<180;k++){if(pred())return;await new Promise(r=>setTimeout(r,15))}throw Error(what)};
  const baserect=stage.getBoundingClientRect(),font=getComputedStyle(slide).fontSize;
  const check=(num,state)=>{
   const f=footer.getBoundingClientRect(),a=stage.getBoundingClientRect(),b=slide.getBoundingClientRect();
   if(Math.abs(a.height-baserect.height)>2||Math.abs(a.width-baserect.width)>2||getComputedStyle(slide).fontSize!==font)failures.push([num,state,'fixed geometry',a.height,baserect.height]);
   if(modal.scrollHeight>modal.clientHeight+2||shell.scrollHeight>shell.clientHeight+2||slide.scrollWidth>slide.clientWidth+2)failures.push([num,state,'overflow',modal.scrollHeight,modal.clientHeight,shell.scrollHeight,shell.clientHeight,slide.scrollWidth,slide.clientWidth]);
   if(f.bottom>innerHeight+2||Math.abs((f.left+f.right)/2-(footer.querySelector('.classroom-page-count').getBoundingClientRect().left+footer.querySelector('.classroom-page-count').getBoundingClientRect().right)/2)>4)failures.push([num,state,'pager alignment']);
   if(getComputedStyle(slide).overflowY!=='hidden')failures.push([num,state,'vertical overflow']);
   stats.maxFallback=Math.max(stats.maxFallback,Number(footer.dataset.screenFallbacks||0));stats.maxPages=Math.max(stats.maxPages,Number(footer.dataset.screenCount||0));
  };
  async function traverse(num,label){
   await tick();const n=Number(footer.dataset.screenCount||1);stats.screens++;check(num,label);
   let i=Number(footer.dataset.screenIndex||1);
   while(i<n){next.click();await tick();const aft=Number(footer.dataset.screenIndex||1);if(aft<=i){failures.push([num,label,'navigation stalled',i,aft,n]);break;}i=aft;stats.screens++;check(num,label+' '+i);}
  }
  const exampleWords=slideIndex=>{const s=publicB1Guest.slides[slideIndex];return s.sourceCoverage?.kind==='vocab-examples'?s.sourceCoverage.targets:null;};
  for(let i=0;i<publicB1Guest.slides.length;i++){
   jump.value=String(i);jump.dispatchEvent(new Event('change'));await tick();const s=publicB1Guest.slides[i];stats.slides++;
   if(s.imageId){await wait(()=>{const im=slide.querySelector('.deck-scene img');return im&&im.complete&&im.naturalWidth>0&&!im.hidden},'image '+(i+1));stats.images++;}
   const initialScene=slide.querySelector('.deck-scene'),content=slide.querySelector('.deck-learning>[data-slide-asset-dependent],.deck-learning>div');
   if(initialScene&&content&&initialScene.getBoundingClientRect().bottom>content.getBoundingClientRect().top+1)failures.push([i+1,'scene not above text']);
   const text=[...slide.querySelectorAll('.slide-line-flow')];
   if(text.length!==s.lines.length)failures.push([i+1,'source line count',text.length,s.lines.length]);
   const targets=exampleWords(i);
   if(targets){
    for(const row of text){
     const hit=[...row.querySelectorAll('.slide-target-keyword')].map(e=>e.textContent),literal=targets.filter(w=>row.textContent.includes(w));
     if(hit.some(w=>!targets.includes(w))||literal.some(w=>!hit.includes(w)))failures.push([i+1,'target underlining',hit,literal]);
     if(hit.some(w=>getComputedStyle([...row.querySelectorAll('.slide-target-keyword')].find(e=>e.textContent===w)).textDecorationStyle!=='dotted'))failures.push([i+1,'target not dotted']);
     stats.exampleRows++;
    }
   }
   if(s.sourceCoverage?.kind==='grammar-examples'){
    const frame=s.sourceCoverage.target;
    for(const row of text){
     const marks=[...row.querySelectorAll('.cx-fixed')].map(e=>e.textContent),exact=slidePatternAnchors(s,row.textContent);
     if(JSON.stringify(marks)!==JSON.stringify(exact)||!marks.length||row.querySelector('.slide-target-keyword'))failures.push([i+1,'construction anchors',frame,marks,exact]);
     if(frame.includes('不論')&&(marks.length!==2||marks[0]!=='不論'||!['都','總是'].includes(marks[1])))failures.push([i+1,'wrong alternate construction',marks]);
     if(frame.includes('首先')&&JSON.stringify(marks)!==JSON.stringify(['首先','其次']))failures.push([i+1,'wrong ordered construction',marks]);
     if(frame.includes('來說')&&JSON.stringify(marks)!==JSON.stringify(['對','來說']))failures.push([i+1,'wrong perspective construction',marks]);
     stats.grammarRows++;
    }
   }
   await tick();if(innerWidth>=1280&&(i===0||i===6)&&Number(footer.dataset.screenCount)!==1)failures.push([i+1,'unnecessary desktop continuation']);
   await traverse(i+1,'default');
   // Exercise all question/reveal states without changing the lesson, and ensure
   // reflow always leaves a fixed canvas and keyboard/click page controls intact.
   let reveal=slide.querySelector('.slide-reveal>summary');if(reveal){reveal.click();await tick();stats.reveals++;check(i+1,'reveal');}
   const qa=slide.querySelector('[data-deck-next]');let q=0;while(qa&&!qa.disabled&&q++<16){qa.click();await tick();stats.questions++;if(slide.querySelector('[data-answer-content]:not([hidden])'))stats.answers++;check(i+1,'question '+q);}
   if(reveal||qa)await traverse(i+1,'interactive');
  }
  return {stats,failures};
 });
 console.log(size.width+'x'+size.height,JSON.stringify(result));
 assert.equal(result.stats.slides,105);assert.equal(result.stats.images,lesson.slides.filter(s=>s.imageId).length);assert.ok(result.stats.answers>0,'teacher projection can reveal reference answers');assert.equal(result.failures.length,0,JSON.stringify(result.failures.slice(0,12)));
 assert.deepEqual(posts,[]);assert.deepEqual(remote,[]);assert.deepEqual(errors,[]);await d.locator('[data-class-close]').click();await d.waitFor({state:'detached'});await p.locator('#public-b1-deck').waitFor();await p.close();
}
(async()=>{const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox']});try{for(const size of [{width:1440,height:900},{width:820,height:1180},{width:390,height:844}])await run(browser,size);console.log('PASS actual guest classroom, 105 slides, local assets, three viewport sizes, full-screen controls, teacher reference answers, target-only vocabulary, no remote writes.')}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
