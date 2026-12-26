const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),site='https://assessment-owner.test/',mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp'};
(async()=>{const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});try{
 const page=await browser.newPage({viewport:{width:1050,height:780}}),external=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
 await page.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.origin!==new URL(site).origin||q.method()!=='GET'){external.push(q.url());return r.abort()}const file=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404});return r.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});});
 await page.goto(site+'launch.html#guest-demo');await page.locator('#public-b1-exam').waitFor();
 // Use the exact published items 15 and 16, identical renderer and media bytes.
 await page.evaluate(async()=>{const d=publicB1Guest,rows=await Promise.all(d.exam.slice(14,16).map(async q=>({...q,audio:await publicB1Asset(q.voiceId,'audio')})));window.testRows=rows;student({kind:'exam',title:d.title,level:d.level,items:rows},{preview:true,guestDemo:true,onClose:publicB1Back})});
 await page.locator('#begin').click();await page.locator('#listen').waitFor({state:'attached'});
 await page.evaluate(()=>{
  const a=document.querySelector('#listen');window.oldAudio=a;window.audioTrace=[];a.playbackRate=4;
  const watch=watchAssessmentAudio;window.watchAssessmentAudio=(...args)=>watch(...args,{stallMs:800,intervalMs:50});
  for(const n of ['playing','ended','pause'])a.addEventListener(n,()=>audioTrace.push({source:'old',n,t:performance.now(),pos:a.currentTime}));
  let calls=0;const native=a.play.bind(a);
  a.play=()=>{calls++;if(calls!==1)return native();return new Promise(resolve=>{window.lateOldPlay=()=>{native().then(resolve,resolve)}})};
  window.oldPlayCalls=()=>calls;
 });
 // First native play is intentionally delayed beyond watchdog. Retrying must
 // reuse the reservation, not add a third legal pass.
 await page.locator('#play-listen').click();await page.locator('#play-count').getByText(/音檔未完整播放/).waitFor();
 assert(await page.locator('#go').isDisabled());assert(await page.locator('#assessment-answer-phase').isHidden());
 await page.locator('#play-listen').click();await page.locator('#play-count').getByText('正在播放第 1／2 遍。',{exact:true}).waitFor();
 // A stale ended notification must not finish an actively playing pass.
 await page.waitForFunction(()=>document.querySelector('#listen').currentTime>0.2);
 await page.locator('#listen').evaluate(a=>a.dispatchEvent(new Event('ended')));
 assert(await page.locator('#assessment-answer-phase').isHidden());
 await page.locator('#assessment-answer-phase').waitFor({state:'visible',timeout:50000});
 const oldEnds=await page.evaluate(()=>audioTrace.filter(x=>x.source==='old'&&x.n==='ended'&&x.pos>=oldAudio.duration-0.08).length);assert.equal(oldEnds,2,'only two actual completed passes');
 assert.equal(await page.evaluate(()=>oldPlayCalls()),3);await page.locator('[name=choice]').first().check();await page.locator('#go').click();
 await page.locator('#listen').waitFor({state:'attached'});await page.evaluate(()=>{const a=document.querySelector('#listen');window.currentAudio=a;a.playbackRate=4;for(const n of ['playing','ended','pause'])a.addEventListener(n,()=>audioTrace.push({source:'new',n,t:performance.now(),pos:a.currentTime}))});
 // Double click the new play control, then resolve the DETACHED prior
 // question's originally pending play callback during the current real audio.
 await page.locator('#play-listen').evaluate(b=>{b.click();b.click()});await page.waitForFunction(()=>currentAudio.currentTime>0.2);
 await page.evaluate(()=>lateOldPlay());await page.waitForTimeout(700);
 assert(await page.evaluate(()=>oldAudio.paused),'detached prior audio must never revive during the current item');
 assert(await page.evaluate(()=>!currentAudio.paused),'current item must keep playing');
 assert(await page.locator('#assessment-answer-phase').isHidden());
 // Exit while the current media is active. Audio elements must be silenced,
 // countdown/late callbacks invalidated and no prior audio may leak into menu.
 await page.locator('#teacher-preview-exit').click();await page.locator('#public-b1-guide').waitFor();
 await page.waitForTimeout(1200);assert(await page.evaluate(()=>oldAudio.paused&&currentAudio.paused));
 // Re-enter, exit during the five-second auto-repeat gap, and wait past the
 // original deadline. No delayed second pass or bell may resurrect that item.
 await page.evaluate(()=>{const d=publicB1Guest;student({kind:'exam',title:d.title,level:d.level,items:[testRows[0]]},{preview:true,guestDemo:true,onClose:publicB1Back})});
 await page.locator('#begin').click();await page.locator('#listen').waitFor({state:'attached'});
 await page.evaluate(()=>{const a=document.querySelector('#listen');window.gapAudio=a;window.gapPlays=0;a.playbackRate=4;a.addEventListener('playing',()=>gapPlays++)});
 await page.locator('#play-listen').click();await page.locator('#play-count').getByText(/準備再聽一次/).waitFor({timeout:30000});
 await page.locator('#teacher-preview-exit').click();await page.locator('#public-b1-guide').waitFor();await page.waitForTimeout(5700);
 assert(await page.evaluate(()=>gapAudio.paused&&gapPlays===1));
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);console.log('PASS actual #15/#16: stalled reservation retry, stale ended ignored, two complete plays, rapid double click, detached delayed old native play cannot overlap, exit silences both and cancels pending repeat; no external writes.');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
