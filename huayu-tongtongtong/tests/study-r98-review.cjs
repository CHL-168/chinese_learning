const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),site='https://r98-study.test/',lesson=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json')));
const expected=new Set([...lesson.reader.vocab.map(v=>v.w),...lesson.reader.learningPlan.flatMap(g=>g.examples)]);
assert.equal(expected.size,89);assert.equal(lesson.reader.pronunciation.length,expected.size);
for(const row of lesson.reader.pronunciation){assert(expected.delete(row.text));assert.equal(row.provider,'azure');assert.equal(row.voiceName,'zh-TW-HsiaoChenNeural');assert.equal(row.rate,'-5%');const a=lesson.assets[row.assetId],data=fs.readFileSync(path.join(root,'data/guest-b1',a.path));assert.equal(a.mime,'audio/mpeg');assert.equal(a.sha256,crypto.createHash('sha256').update(data).digest('hex'));assert.equal(a.bytes,data.length);}
assert.equal(expected.size,0);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4'};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});try{
 for(const viewport of [{width:390,height:844},{width:820,height:1180},{width:1440,height:900}]){
  const p=await b.newPage({viewport}),remote=[],errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.origin!==new URL(site).origin||q.method()!=='GET'){remote.push(q.method()+' '+u.origin);return r.abort();}const file=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404});return r.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});});
  await p.goto(site+'launch.html#guest-demo');await p.locator('#public-b1-study').click();
  const h=p.locator('#study-journey');await h.locator('[data-journey-module=vocabulary]').click();
  const screens=h.locator('.j-screen'),labels=await screens.evaluateAll(x=>x.map(n=>({title:n.dataset.screenTitle,kind:n.dataset.journeyScreen})));
  const first=labels.findIndex(x=>x.kind==='practice');assert.equal(first,3,JSON.stringify(labels));
  assert(!labels.some(x=>x.title.startsWith('補充原文')||x.title.startsWith('例句')));
  const parallel=labels.findIndex(x=>x.title.startsWith('平行情境'));assert(parallel>first+1);
  assert(labels[parallel+1].kind==='practice');
  await h.locator('.j-screen:not([hidden]) img').waitFor({state:'visible'});if(process.env.HUAYU_R98_STUDY_SCREEN_DIR)await p.screenshot({path:path.join(process.env.HUAYU_R98_STUDY_SCREEN_DIR,viewport.width+'-情境呈現.png')});
  await h.locator('[data-journey-screen-next]').click();
  const visible=h.locator('.j-screen:not([hidden])');assert.equal(await visible.locator('[data-journey-word-audio]').count(),4);if(process.env.HUAYU_R98_STUDY_SCREEN_DIR)await p.screenshot({path:path.join(process.env.HUAYU_R98_STUDY_SCREEN_DIR,viewport.width+'-本組詞語.png')});
  for(const word of lesson.reader.learningPlan[0].words){const control=visible.locator('[data-journey-word-audio]').filter({hasText:'聽詞語'}).and(visible.locator('[data-journey-word-audio="'+word+'"]'));await control.click();await p.waitForFunction(()=>[...document.querySelectorAll('.j-screen:not([hidden]) audio')].some(a=>!a.paused&&a.currentTime>0));}
  await visible.locator('[data-journey-examples-open]').click();
  const ref=h.locator('[data-journey-source-screen]');assert.equal(await ref.locator('.j-reading li').count(),lesson.reader.lines.length);
  const examples=ref.locator('[data-study-reference-examples] li');assert.equal(await examples.count(),4);assert.equal(await ref.locator('[data-journey-example-audio]').count(),4);
  for(const row of await examples.all()){await row.locator('[data-journey-example-audio]').click();await p.waitForFunction(()=>[...document.querySelectorAll('[data-journey-source-screen] audio')].some(a=>!a.paused&&a.currentTime>0));assert.equal(await p.evaluate(()=>[...document.querySelectorAll('[data-journey-source-screen] audio')].filter(a=>!a.paused).length),1);}
  if(process.env.HUAYU_R98_STUDY_SCREEN_DIR)await p.screenshot({path:path.join(process.env.HUAYU_R98_STUDY_SCREEN_DIR,viewport.width+'-教材例句.png')});
  await ref.locator('[data-journey-reference-back]').click();assert.equal(await visible.getAttribute('data-screen-title'),'本組生詞');
  await h.locator('[data-journey-phase=practice]').click();assert.equal(await visible.getAttribute('data-screen-title'),'同一情境 · 問答 1');if(process.env.HUAYU_R98_STUDY_SCREEN_DIR)await p.screenshot({path:path.join(process.env.HUAYU_R98_STUDY_SCREEN_DIR,viewport.width+'-同情境練習.png')});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
  assert.equal(await h.locator('.j-step-footer').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight+1),true);
  if(viewport.width===390){
   // All 89 dedicated recordings must decode in the browser. No provider call,
   // no data write; bytes are the exact immutable local assets used by the entry.
   const decoded=await p.evaluate(async()=>{const ctx=new AudioContext(),out=[];for(const row of publicB1Guest.reader.pronunciation){const a=publicB1Guest.assets[row.assetId],r=await fetch('./data/guest-b1/'+a.path);const data=await ctx.decodeAudioData(await r.arrayBuffer());out.push(data.duration);}await ctx.close();return out;});assert.equal(decoded.length,89);assert(decoded.every(x=>x>0.15&&x<30));
  }
  console.log(viewport.width+' first practice page '+(first+1)+' / '+labels.length+'; '+labels.map(x=>x.title).join(' → '));
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);await p.close();
 }
 // Independently verify the generated teacher path: optional exact source examples
 // are separate from contextual model rows, batch slots use the existing contract.
 const p=await b.newPage();await p.route('**/*',async r=>{const u=new URL(r.request().url()),f=path.join(root,decodeURIComponent(u.pathname.slice(1)));return u.origin===new URL(site).origin&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||'application/octet-stream'}):r.abort();});await p.goto(site+'launch.html');
 const unit=await p.evaluate(()=>{const group={id:'g',kind:'vocabulary',examples:['我能方便地搭車。','他坐公車來了。','科技很方便。'],words:['方便','公車']},reader={lines:[{zh:'他坐公車來了。'}],learningPlan:[group]},learning={modelLines:[{sp:'',zh:'科技很方便。'}]},row={studyCoverageId:'g',studyUnit:{designRevision:1,kind:'vocabulary',learning,words:[]},reader};const d={sourceChecked:true,source:'我能方便地搭車。\n他坐公車來了。\n科技很方便。',study:[row]};const added=enrichStudyReferenceAudioDraft(d),again=enrichStudyReferenceAudioDraft(d);const extra=row.studyUnit.learning.modelLines.find(l=>l.sourceExample===true),inventory=studyAudioBatchItems(d);return {added,again,extra,sourceExampleLabel:inventory.some(t=>t.kind==='unit-model'&&t.label.includes('原教材例句')),modelCount:row.studyUnit.learning.modelLines.length};});
 assert.equal(unit.added,1);assert.equal(unit.again,0);assert.equal(unit.extra.zh,'我能方便地搭車。');assert(unit.sourceExampleLabel);assert.equal(unit.modelCount,2);
 const spoken=await p.evaluate(()=>{const sourceExample='我們搭公車，因為很方便。',id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',g={id:'ref',kind:'vocabulary',title:'搭車',words:['方便'],examples:[sourceExample],lineIndices:[0],practicePrompt:'怎麼去？'},u={designRevision:1,kind:'vocabulary',words:[],learning:{modelLines:[{zh:'我坐公車。'},{sp:'',zh:sourceExample,base:sourceExample,voice:'female',sourceExample:true,audioStatus:'ready'}]},production:{task:'說說你怎麼去。',checklist:['說清楚']}},d={level:'B1',reader:{lines:[{zh:'我坐公車。'}],vocab:[{w:'方便',py:'fāngbiàn',tr:'convenient'}],learningPlan:[g]},items:[{studyCoverageId:g.id,prompt:g.practicePrompt,example:'我坐公車。',studyUnit:u}]};const model=buildHuayuJourney(d),host=document.createElement('div');host.id='new-reference-test';document.body.replaceChildren(host);window.refAudio=[];mountHuayuJourney(host,model,{initialState:{sectionId:'vocabulary',blockIndex:0,showHome:false},startAtBookmark:true,onPlay:async rows=>window.refAudio.push(...rows.map(x=>({kind:x.unitAudioKind,index:x.unitAudioIndex,zh:x.zh})))});
 const p1=host.querySelector('.j-screen:not([hidden])'),separate=!p1.textContent.includes(sourceExample);host.querySelector('[data-journey-examples-open]').click();host.querySelector('[data-journey-example-audio]').click();return {separate,rows:window.refAudio};});
 assert(spoken.separate);assert.deepEqual(spoken.rows,[{kind:'model',index:1,zh:'我們搭公車，因為很方便。'}]);
 console.log('PASS R98: all 89 clips decoded, authentic public word/example playback, fewer vocabulary pages, isolated new teacher exact source-example audio slots.');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
