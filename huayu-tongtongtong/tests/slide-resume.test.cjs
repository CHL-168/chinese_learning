const A=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../launch.html'),'utf8');
const fixture={title:'寒假計畫',level:'A2',tbcl:'3',goals:[],source:'',slides:[],study:[],exam:[]};
const app='https://slides-isolated.test/', calls=[], faults=[], stored=new Map();
let sectionBlocked=true, imageBlocked=false, imageCalls=0, rate=false, mode='retry';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/RicAAAAASUVORK5CYII=';
function slides(parameter){
 const {phase}=parameter;return {slides:phase.slots.map((s,i)=>{
  const j=+s.id.match(/\d+$/)[0], type=phase.id.split('-').at(-1);
  const qa=[{prompt:'週六你去哪裡？',answer:type==='dialog'&&j===2&&phase.slots.length>1?'':'我去公園。'}];
  const lines=type==='dialog'?[{sp:'小明',zh:j===1?'你想去哪裡？':'你想做什麼？'},{sp:'小玉',zh:j===1?'我想去公園。':'我想搭公車。'},{sp:'小明',zh:j===1?'我們早上去吧！':'我下午也去。'}]:[{sp:'',zh:'星期六我想跟朋友去公園運動。'+s.id},{sp:'',zh:'我們搭公車。'+s.id},{sp:'',zh:'我們準備了水。'+s.id}];
  return {slotId:s.id,title:'週末想做什麼 '+s.id,body:'老師備課註記',studentTask:'和同學說你的計畫 '+s.id,sceneDescription:'兩位學生在臺灣社區公園散步，有大樹和公車站。',vocab:['公園','運動','朋友'].map(w=>({w})),lines,questions:qa};
 })};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage({viewport:{width:390,height:850}});
 p.setDefaultTimeout(12000);p.on('pageerror',e=>faults.push(e.stack));p.on('dialog',d=>d.accept());
 const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
 try{
 await p.route('**/*', async r=>{
  const x=r.request(),url=x.url(),path=new URL(url).pathname;
  if(url===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(x.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  if(path.includes('/storage/v1/object/')){
   if(x.method()==='POST'){stored.set(path, {body:x.postDataBuffer(), type:x.headers()['content-type']||'image/png'});return r.fulfill({status:200,headers:cors,body:''});}
   const hit=stored.get(path.replace('/authenticated/', '/'))||stored.get(path);
   if(!hit)return r.fulfill({status:404,headers:cors,body:''});
   return r.fulfill({status:200,headers:{...cors,'content-type':hit.type},body:hit.body});
  }
  if(x.method()!=='POST')return r.fulfill({status:404,body:''});
  const body=x.postDataJSON()||{};let json={}, status=200;
  if(path==='/auth/v1/token')json={access_token:'mock-only',user:{id:'00000000-0000-4000-8000-000000000001'}};
  else if(path.endsWith('_dashboard'))json={allowed:true,units:[{id:'frozen',title:fixture.title}],learners:[],links:[],work:[]};
  else if(path.endsWith('_reload'))json=fixture;
  else if(path.endsWith('_history'))json={classes:[],assignments:[],work:[]};
  else if(path.endsWith('/huayu-teaching-draft')){
   calls.push([body.phase.id,body.phase.slots.map(s=>s.id)]);
   if(rate){status=429;json={code:'teacher_limit',error:'已達用量上限'};}
   else if(body.phase.id==='ppp-text'&&(sectionBlocked||body.phase.slots.length>=4)){
    status=502;json={code:'upstream_unavailable',error:'無回應'};
   }else json=slides(body);
  }
  else if(path.endsWith('_slide_image_storage_status'))json={ok:true,bucket:'huayu-slide-scenes',maxImageBytes:1048576,maxDraftBytes:16000000};
  else if(path.endsWith('_slide_image_asset'))json={ok:true,id:body.p_id,path:body.p_path};
  else if(path.endsWith('/huayu-slide-media')){imageCalls++;status=imageBlocked?502:200;json=imageBlocked?{}:{image};}
  else if(path.endsWith('_save')||path.endsWith('_publish'))throw Error('unexpected write '+path);
  return r.fulfill({status,json,headers:cors});
 });
 async function login(){
  if(await p.locator('#who').isVisible()){await p.locator('#who').fill('test@example.test');await p.locator('#pass').fill('fake');await p.locator('#form button').click();}
  await p.locator('#prep-steps').waitFor();
 }
 await p.goto(app);await login();
 const seed=await p.evaluate(()=>{
  active='frozen';unit.title='寒假計畫';unit.source='我寒假想跟朋友一起到臺中玩。我們打算坐公車去公園運動，下午一起吃飯。';
  unit.tbcl='3';unit.level='A2';unit.method='溝通型';unit.minutes=100;unit.goals=['能說出計畫','能詢問行程','能改變地點再說'];unit.goal=unit.goals.join('\n');
  unit.slides=[{title:'原簡報',studentTitle:'原簡報',lines:[],vocab:[],questions:[],body:'',sceneDescription:''}];
  syncHeader(true);$('minutes').value='100';planOK=true;sourceReview.checked=sourceReview.parts.map(()=>true);unit.sourceChecked=true;
  tbclReview={key:tbclKey(),approved:true,items:[]};syncTBCL();$('approval').checked=true;prepShow(4,false);storePrepDraft();
  return {goals:goalRows(), method:$('method').value,tbcl:$('tbcl').value};
 });
 A.equal(seed.goals.length,3);console.log('Seed',seed);
 await p.locator('#generate').click();
 await p.waitForFunction(()=>document.querySelector('#resume-slide-plan')&&!document.querySelector('#resume-slide-plan').hidden,{},{timeout:42000});
 A.equal(await p.evaluate(()=>unit.slides[0].title),'原簡報');
 A.equal(await p.locator('#slide-plan-meter').evaluate(v=>v.value),3);
 A.deepEqual(calls.filter(x=>x[0]==='ppp-dialog').map(x=>x[1].length),[4,1]);
 A.deepEqual(calls.filter(x=>x[0]==='ppp-text').map(x=>x[1].length),[4,2]);
 A.match(await p.locator('#slide-feedback').innerText(),/篇章與表達/);
 const expected=(await p.evaluate(()=>draftCheckpointKey(unit)));
 A.equal(await p.evaluate(async k=>(await draftCheckpoint('read',k)).stages.length,expected),3);
 await p.reload();await login();
 const data=await p.evaluate(()=>({active,goals:goalRows(),planOK,step:prepAt,tbclApproved:!!tbclReview?.approved}));
 console.log('Restored form',data);
 await p.evaluate(()=>{prepShow(4,false)});
 sectionBlocked=false;imageBlocked=true;
 await p.locator('#generate').click();
 await p.waitForFunction(()=>unit.slides.length===15,{},{timeout:42000});
 A.deepEqual(calls.map(x=>x[0]),['ppp-lex','ppp-form','ppp-dialog','ppp-dialog','ppp-text','ppp-text','ppp-text','ppp-text','ppp-text']);
 A.equal(imageCalls,0,'text generation never calls image provider');
 await p.locator('[data-scene-phase="lex"] summary').click();
 await p.getByRole('button',{name:'詞彙教學：生成這階段的圖'}).click();
 await p.waitForFunction(()=>document.querySelector('#slide-scene-note').textContent.includes('本批已結束'));
 A.equal(await p.evaluate(()=>unit.slides.length),15,'failed illustration does not hide completed text');
 A.equal(imageCalls,1);
 imageBlocked=false;
 await p.getByRole('button',{name:'詞彙教學：續做這階段未完成的圖'}).click();
 await p.waitForFunction(()=>unit.slides.filter(s=>s.lessonTiming.phaseId==='ppp-lex'&&(s.image||s.imageId)).length===3);
 A.equal(imageCalls,2);
 A.equal(await p.evaluate(()=>unit.slides.filter(s=>!!(s.image||s.imageId)).length),3,'other stages are not charged');
 await p.reload();await login();
 await p.waitForFunction(()=>unit.slides.length===15&&unit.slides.filter(s=>!!(s.image||s.imageId)).length===3);
 await p.evaluate(()=>{prepShow(4,false)});
 await p.locator('[data-scene-phase="form"] summary').click();
 await p.getByRole('button',{name:'句型教學：生成這階段的圖'}).click();
 await p.waitForFunction(()=>unit.slides.filter(s=>s.lessonTiming.phaseId==='ppp-form'&&(s.image||s.imageId)).length===3);
 A.equal(imageCalls,2,'same scene reused in a different phase without another AI request');
 A.equal(calls.length,9);
 if(!await p.locator('#slide-thumbnails').evaluate(el=>el.open))await p.locator('#slide-thumbnails > summary').click();
 const before=await p.evaluate(()=>unit.slides.slice(0,2).map(x=>x.title));
 await p.getByRole('button',{name:'後移第 1 張',exact:true}).click();
 A.deepEqual(await p.evaluate(()=>unit.slides.slice(0,2).map(x=>x.title)),before.reverse());
 await p.evaluate(()=>moveSlide(0));
 await p.locator('#start-classroom').click();
 const modal=p.getByRole('dialog',{name:'上課簡報'});
 await modal.waitFor();A.equal(await modal.locator('h2').innerText(),before[0]);
 await p.keyboard.press('ArrowRight');A.equal(await modal.locator('h2').innerText(),before[1]);
 await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
 await p.evaluate(()=>{$('title').value='新測試課程';});
 rate=true;
 await p.evaluate(()=>prepShow(4,false));
 await p.locator('#generate').click();
 await p.waitForFunction(()=>document.querySelector('#slide-feedback').textContent.includes('24 小時用量'),{},{timeout:20000});
 A.equal(calls.length,10);
 A.equal(await p.evaluate(()=>unit.slides.length),15); A.deepEqual(faults,[]);
 console.log('PASS: quality repaired one slot; simulated service failure and reload restored 3 teaching sections; only missing section retried, applied text before images, recovered from mock image failure and reloaded completed pictures, reused image across stages, reorder, quota stops without extra requests, untouched fixture and no release');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
