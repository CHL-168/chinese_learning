const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),site='https://study-dec26.test/',lesson=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json')));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4'};
(async()=>{const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});try{
 for(const size of [{width:390,height:844},{width:820,height:1180},{width:1440,height:900}]){
  const p=await browser.newPage({viewport:size});const errors=[],remote=[],posts=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==new URL(site).origin){remote.push(u.origin);return r.abort();}if(r.request().method()!=='GET'){posts.push(u.pathname);return r.abort();}const f=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404});return r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||'application/octet-stream'});});
  await p.goto(site+'launch.html#guest-demo');await p.locator('#public-b1-study').waitFor();await p.locator('#public-b1-study').click();const host=p.locator('#study-journey');await host.locator('[data-journey-module=text]').waitFor();
  assert.equal(await host.locator('[data-journey-module]').count(),5);assert.equal(await host.locator('[data-journey-module=dialogue]').isDisabled(),true);assert.match(await host.locator('[data-journey-module=dialogue]').innerText(),/未提供獨立原對話/);
  await host.locator('[data-journey-module=text]').click();
  const current=host.locator('.j-screen:not([hidden])');assert.match(await current.innerText(),/看圖，預測課文內容/);await current.locator('img').waitFor({state:'visible'});await p.waitForFunction(()=>document.querySelector('.j-screen:not([hidden]) img').naturalWidth>0);assert.equal(await current.locator('.j-cycle-answer').count(),0);
  const predictionPosition=await current.getAttribute('data-journey-screen-index'),before=await current.boundingBox();const {fig,question}=await current.evaluate(e=>({fig:e.querySelector('img').getBoundingClientRect().bottom,question:e.querySelector('.j-cycle-question').getBoundingClientRect().top}));assert(fig<=question);
  await host.locator('[data-journey-reference-open]').click();const material=host.locator('.j-material-dialog[open]');assert.equal(await material.count(),1);assert.equal(await material.locator('.j-material-paragraph').count(),4);assert.equal(await material.locator('.j-reading li').count(),12);const readback=await material.locator('.guide-sentence-zh').evaluateAll(es=>es.map(e=>{const c=e.cloneNode(true);c.querySelectorAll('[data-aid]').forEach(x=>x.remove());return c.textContent;}));assert.deepEqual(readback,lesson.reader.lines.map(l=>l.zh));
  await material.locator('[data-journey-play-section]').first().click();await p.waitForFunction(()=>document.querySelector('.j-material-dialog audio')?.currentTime>0,{},{timeout:20000});
  await material.locator('[data-journey-reference-back]').click();assert.equal(await current.getAttribute('data-journey-screen-index'),predictionPosition);assert.deepEqual(await current.boundingBox(),before);
  assert.equal(await host.locator('[data-journey-screen-prev]').textContent(),'上頁');assert.equal(await host.locator('[data-journey-screen-next]').textContent(),'下頁');
  if(size.width===1440){
   await host.locator('[data-journey-fullscreen]').click();await p.waitForFunction(()=>document.fullscreenElement?.classList.contains('j-step-dialog')||document.querySelector('[data-journey-fullscreen]').textContent==='已使用滿版');
   if(await p.evaluate(()=>!!document.fullscreenElement)){assert.equal(await p.evaluate(()=>document.fullscreenElement.className),'j-step-dialog');await host.locator('[data-journey-fullscreen]').click();await p.waitForFunction(()=>!document.fullscreenElement);}
  }
  await host.locator('.j-step-dialog [data-journey-home]').click();await host.locator('[data-journey-module=vocabulary]').click();
  const targets=lesson.reader.learningPlan[0].words;
  await host.locator('[data-journey-screen-next]').click();await host.locator('[data-journey-examples-open]').click();
  const targetProof=await host.locator('[data-journey-source-screen] .j-cycle-examples').evaluateAll((cards,targets)=>cards.map(c=>({text:c.querySelector('li')?.textContent,marks:[...c.querySelectorAll('.j-target-mark')].map(x=>x.textContent)})),targets);
  assert(targetProof.some(x=>x.marks.length>0));assert(targetProof.every(x=>x.marks.every(w=>targets.includes(w))));await host.locator('[data-journey-reference-back]').click();
  await host.locator('.j-step-dialog [data-journey-home]').click();await host.locator('[data-journey-module=structure]').click();
  const structural=await host.locator('.j-cycle-examples').evaluateAll(cards=>cards.map(c=>({text:c.querySelector('li')?.textContent,marks:[...c.querySelectorAll('.j-target-mark')].map(x=>x.textContent)})));assert(structural.some(x=>x.marks.includes('不論')&&(x.marks.includes('都')||x.marks.includes('總是'))));
  await host.locator('.j-step-dialog [data-journey-home]').click();
  // Exercise every real 32-block rendering, including all existing scoped practice,
  // question answer reveal/audio control states and real image decodes. Actual
  // public fixture course and immutable public assets; no learner identity or POST.
  const report=await p.evaluate(async ({d,site})=>{
   const sample={kind:'study',title:d.title,level:d.level,goals:d.goals,reader:d.reader,items:d.study},m=buildHuayuJourney(sample),test=document.createElement('div');document.body.replaceChildren(test);
   let pages=0,images=0,reveals=0,media=0;const bad=[],frames=new Map(),order=[];
   const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   for(const sec of m.sections)for(const [i,block] of sec.blocks.entries()){
    mountHuayuJourney(test,m,{initialState:{sectionId:sec.id,blockIndex:i,showHome:false},startAtBookmark:true,onScene:async(index,parallel)=>{const a=d.assets[d.study[index].media[parallel?'parallelImageId':'imageId']];return a?site+'data/guest-b1/'+a.path:null;},onCyclePlay:async(index,slot,_,player)=>{const a=d.assets[d.study[index].media.cycleVoice?.[slot]?.playlistIds?.[0]];if(a){player.src=site+'data/guest-b1/'+a.path;player.hidden=false;media++;}},onPlay:async()=>{},practiceSection:(box,scope)=>studyReaderPractice(box,d.reader,d.reader.lines,{scope})});
    await raf();const dialog=test.querySelector('.j-step-dialog'),screens=[...dialog.querySelectorAll('[data-journey-screen]')];const frame=dialog.getBoundingClientRect(),size=[frame.width,frame.height];frames.set(String(size),true);const sequence=[];
    for(let k=0;k<screens.length;k++){
     const active=screens.filter(n=>!n.hidden);await raf();const card=active[0],stage=dialog.querySelector('.j-step-main'),foot=dialog.querySelector('.j-step-footer').getBoundingClientRect();
     const imgs=[...card.querySelectorAll('img')];await Promise.all(imgs.map(x=>x.decode().catch(()=>{})));images+=imgs.filter(x=>x.naturalWidth).length;
     const check=phase=>{const box=card.getBoundingClientRect(),deck=dialog.querySelector('.j-step-deck').getBoundingClientRect();const over=stage.scrollHeight-stage.clientHeight;if(active.length!==1||foot.bottom>innerHeight+1||over>2||Math.abs(box.height-deck.height)>1||Math.abs(box.width-deck.width)>1)bad.push({section:sec.id,i,k,phase,label:card.dataset.screenTitle,over,foot:foot.bottom,stage:stage.clientHeight,frame:[box.height,deck.height]});};
     check('default');sequence.push(card.dataset.screenTitle);
     const reveal=card.querySelector('[data-journey-cycle-answer]');if(reveal&&reveal.offsetWidth){reveal.click();await raf();reveals++;check('revealed');const hear=[...card.querySelectorAll('[data-journey-cycle-audio]')].find(x=>!x.hidden&&x.textContent==='聽示範');if(hear){hear.click();await raf();check('audio');}reveal.click();}
     pages++;if(k<screens.length-1)dialog.querySelector('[data-journey-screen-next]').click();
    }
    if(sec.id==='text')order.push(sequence);dialog.close();
   }
   return {groups:m.sections.reduce((n,s)=>n+s.blocks.length,0),cycles:m.sections.reduce((n,s)=>n+s.blocks.filter(b=>b.cycle).length,0),words:m.vocabulary.length,structures:m.sections.find(s=>s.id==='structure').blocks.length,source:m.original.length,pages,images,reveals,media,bad,frames:[...frames.keys()],order};
  },{d:lesson,site});
  assert.deepEqual([report.groups,report.cycles,report.words,report.structures,report.source],[32,27,31,8,12]);assert.equal(report.frames.length,1);assert(report.images>0&&report.reveals>0&&report.media>0);
  for(const seq of report.order){assert.equal(seq[0],'情境預測');assert(seq.some(x=>x.startsWith('原文')));assert(seq.indexOf('理解示範')>seq.findIndex(x=>x.startsWith('原文')));assert(!seq.includes('學習重點')&&!seq.includes('篇章組織'));}
  console.log('B1 '+size.width+' actual groups '+report.groups+' pages '+report.pages+' images '+report.images+' reveals '+report.reveals+' audio-controls '+report.media+' overflow '+report.bad.length);if(report.bad.length)console.log(JSON.stringify(report.bad.slice(0,25)));assert.deepEqual(report.bad,[]);
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);assert.deepEqual(posts,[]);await p.close();
 }
 console.log('PASS all actual B1 source, layout, contextual tasks, fixed canvas, public entry, no external calls');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
