const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'launch.html'),'utf8'),sound=fs.readFileSync(path.join(root,'assets/listening-cue.mp3'));
const assetHash=crypto.createHash('sha256').update(sound).digest('hex');
assert.equal(assetHash,'bfd0555c356fa985fbe81bfc0bdaf90e4d3b87d0892790636f6d8caf75f5caf9');
const cue=html.slice(html.indexOf('let assessmentCueShared;'),html.indexOf('// End shared assessment cue helper.'));
const play=html.slice(html.indexOf('var assessmentPlaybackOwner='),html.indexOf('function assessmentListen('));
assert(cue.includes('decodeAudioData')&&play.includes('cue?.play()'));assert(!cue.includes('createOscillator'));
const site='https://assessment-cue.test/launch.html';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  for(const scenario of [{missing:false,limit:2,cues:1},{missing:true,limit:2,cues:0},{missing:false,limit:1,cues:0},{missing:false,limit:2,cues:1,expired:true},{missing:false,limit:2,cues:1,lostEnded:true},{missing:false,limit:2,cues:1,stall:true}]){
   const p=await browser.newPage();p.setDefaultTimeout(18000);
   const errors=[];let downloads=0;p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.href===site)return r.fulfill({body:'<!doctype html><button id="play">Play</button><audio id="item" preload="auto"></audio><button id="go">Next</button><p id="count"></p>',contentType:'text/html'});
    if(u.pathname==='/assets/listening-cue.mp3'){downloads++;if(scenario.missing)return r.fulfill({status:404,body:''});return r.fulfill({body:sound,contentType:'audio/mpeg'});}
    return r.abort();
   });
   await p.goto(site);await p.addScriptTag({content:cue+'\n'+play});
   await p.evaluate(({sample,limit,expired,lostEnded,stall})=>{
    const audio=document.querySelector('#item');audio.src=sample;
    window.trace=[];
    const ctx=window.AudioContext||window.webkitAudioContext;
    const original=ctx.prototype.createBufferSource;
    ctx.prototype.createBufferSource=function(){const n=original.call(this),s=n.start.bind(n);n.start=(...args)=>{window.trace.push({event:'cue',time:performance.now(),duration:n.buffer?.duration,audioPaused:audio.paused||audio.ended});return s(...args)};return n};
    audio.addEventListener('playing',()=>window.trace.push({event:'playing',time:performance.now()}));
    audio.addEventListener('ended',()=>{window.trace.push({event:'ended',time:performance.now()});if(expired) setTimeout(()=>{window.expired=true;assessmentCueShared?.stop()},200);});
    if(lostEnded){const original=audio.addEventListener.bind(audio);audio.addEventListener=(name,fn,...opts)=>{if(name!=='ended')original(name,fn,...opts)}}
    if(stall){const original=audio.play.bind(audio);let calls=0;audio.play=()=>++calls===1?new Promise(()=>{}):original();const watch=watchAssessmentAudio;window.watchAssessmentAudio=(...args)=>watch(...args,{stallMs:750,intervalMs:50});}
    let used=0;window.reserveCount=()=>used;
    const rpc=async action=>{if(action==='reserve')used++;return {ok:true,used,limit,nextPlayAt:new Date(Date.now()).toISOString()}};
    wholePaperListen(audio,document.querySelector('#play'),document.querySelector('#go'),{used,limit,nextPlayAt:null},rpc,document.querySelector('#count'),()=>audio.isConnected&&!window.expired);
   },{sample:'data:audio/mpeg;base64,'+sound.toString('base64'),limit:scenario.limit,expired:scenario.expired,lostEnded:scenario.lostEnded,stall:scenario.stall});
   await p.click('#play');if(scenario.stall){await p.waitForFunction(()=>!document.querySelector('#play').disabled&&document.querySelector('#count').textContent.includes('未完整播放'));assert.equal(await p.locator('#go').isDisabled(),true);assert.equal(await p.evaluate(()=>window.reserveCount()),1);await p.click('#play');}if(scenario.expired){await p.waitForFunction(()=>window.expired===true);await p.waitForTimeout(5300);assert.equal(await p.locator('#go').isDisabled(),true);}else await p.waitForFunction(()=>!document.querySelector('#go').disabled,{},{timeout:18000});
   const trace=await p.evaluate(()=>window.trace),plays=trace.filter(t=>t.event==='playing'),ends=trace.filter(t=>t.event==='ended'),cues=trace.filter(t=>t.event==='cue');
   assert.equal(plays.length,scenario.expired?1:scenario.limit);assert.equal(ends.length,scenario.expired?1:scenario.limit);assert.equal(cues.length,scenario.cues);
   if(scenario.limit===2&&!scenario.expired)assert(plays[1].time-ends[0].time>=4900,'the rest interval stays intact');
   if(cues.length){assert(cues[0].audioPaused);assert(cues[0].duration>0&&cues[0].duration<1.1);assert(cues[0].time>=ends[0].time-10);if(!scenario.expired)assert(cues[0].time+cues[0].duration*1000<plays[1].time);}
   assert.equal(await p.evaluate(()=>window.reserveCount()),scenario.expired?1:scenario.limit);assert.equal(downloads,1);assert.deepEqual(errors,[]);await p.close();
  }
  console.log('PASS: licensed local MP3 decoded, cue only between repeats, no overlap, five-second gap, failure retains visual countdown, one-play has no cue, deadline cancels repeat, missing ended fallback and stalled playback retry do not consume an extra reservation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
