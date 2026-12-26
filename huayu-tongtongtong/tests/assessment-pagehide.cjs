const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),site='https://assessment-pagehide.test/',mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp'};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||process.env.HUAYU_TEST_CHROMIUM||undefined,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});try{
 const p=await b.newPage(),unexpected=[],errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.origin!==new URL(site).origin||q.method()!=='GET'){unexpected.push(q.url());return r.abort()}if(u.pathname==='/other')return r.fulfill({body:'<!doctype html><h1>Other local page</h1>',contentType:'text/html'});const file=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404});return r.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});});
 async function open(index){await p.goto(site+'launch.html#guest-demo');await p.locator('#public-b1-exam').waitFor();await p.evaluate(async index=>{const d=publicB1Guest,q=d.exam[index],audio=q.voiceId?await publicB1Asset(q.voiceId,'audio'):null;student({kind:'exam',title:d.title,level:d.level,items:[{...q,...(audio?{audio}:{})}]},{preview:true,guestDemo:true,onClose:publicB1Back})},index);await p.locator('#begin').click();}
 // Real browser navigation: actual pagehide tears down active playback before
 // the previous document is discarded/cached. No visibilitychange listener.
 await open(12);await p.locator('#play-listen').click();await p.waitForFunction(()=>document.querySelector('#listen').currentTime>.2);
 await p.evaluate(()=>{const a=document.querySelector('#listen');window.addEventListener('pagehide',e=>sessionStorage.setItem('hide-proof',JSON.stringify({persisted:e.persisted,paused:a.paused,src:a.getAttribute('src'),owner:assessmentPlaybackOwner===null,cue:assessmentCueShared===null})),{once:true});});
 await p.goto(site+'other');const proof=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('hide-proof')));assert(proof.paused&&proof.src===null&&proof.owner&&proof.cue,JSON.stringify(proof));
 // Controlled cached restore while original native play is still deferred.
 // Invoke the old callback after pagehide; it cannot restart audio or reveal
 // the answer. Restoring the cached document requires explicit user action.
 await open(12);await p.evaluate(()=>{const a=document.querySelector('#listen');window.old=a;const play=a.play.bind(a);a.play=()=>new Promise(resolve=>window.late=()=>play().then(resolve,resolve));});await p.locator('#play-listen').click();await p.waitForFunction(()=>typeof late==='function');
 await p.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));late();});await p.waitForTimeout(500);
 assert(await p.evaluate(()=>old.paused&&!old.hasAttribute('src')&&assessmentPlaybackOwner===null&&assessmentCueShared===null));
 await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await p.locator('#exam-page-return').waitFor();assert(await p.locator('#assessment-answer-phase').isHidden());assert(await p.locator('#play-listen').isDisabled());assert(await p.locator('#go').isDisabled());assert(await p.locator('#teacher-preview-exit').isEnabled());await p.locator('#teacher-preview-exit').click();await p.locator('#public-b1-guide').waitFor();
 // The mic permission may resolve after departure. The real fake-device
 // stream is stopped immediately, and no recording is saved/uploaded.
 await open(18);await p.evaluate(()=>{const native=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>window.lateMic=async()=>{window.micStream=await native({audio:true});resolve(micStream)});});
 await p.locator('#record').click();await p.waitForFunction(()=>typeof lateMic==='function');await p.evaluate(async()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));await lateMic();});
 await p.waitForFunction(()=>micStream.getTracks().every(t=>t.readyState==='ended'));assert(await p.evaluate(()=>mic===null&&!mediaPromise&&assessmentRecorderRun===null));assert(await p.locator('#voice-confirm').isDisabled());
 await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await p.locator('#exam-page-return').waitFor();await p.locator('#teacher-preview-exit').click();
 assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);console.log('PASS actual browser pagehide navigation, delayed native play after cached departure, explicit safe re-entry, late microphone stream released without recording or upload, no external requests.');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
