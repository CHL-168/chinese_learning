const A=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../launch.html'),'utf8');
const fixture={title:'寒假計畫',level:'A2',tbcl:'3',goals:[],source:'',slides:[],study:[],exam:[]};
const app='https://slides-isolated.test/', calls=[], faults=[], stored=new Map();
let sectionBlocked=true, imageBlocked=false, imageCalls=0, rate=false, mode='retry';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/RicAAAAASUVORK5CYII=';
const {fixtureSlides}=require('./support/ppp-mock.cjs');
function slides(parameter){
 return fixtureSlides(parameter,{forceMissing:(slot,step)=>parameter.phase.id==='ppp-form'&&step===2&&parameter.phase.slots.length>1});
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
 const plan=await p.evaluate(()=>slideMethodBlueprint(unit.method,unit.minutes,unit.goals));
 const expectedSlides=plan.flatMap(x=>x.slots).length,lexCount=plan.find(x=>x.id==='ppp-lex').slots.length,formCount=plan.find(x=>x.id==='ppp-form').slots.length;
 await p.locator('#generate').click();
 await p.waitForFunction(()=>document.querySelector('#resume-slide-plan')&&!document.querySelector('#resume-slide-plan').hidden,{},{timeout:42000});
 A.equal(await p.evaluate(()=>unit.slides[0].title),'原簡報');
 A.equal(await p.locator('#slide-plan-meter').evaluate(v=>v.value),3);
 A.deepEqual(calls.filter(x=>x[0]==='ppp-form').map(x=>x[1].length),[3,1]);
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
 await p.waitForFunction(n=>unit.slides.length===n,expectedSlides,{timeout:42000});
 A.deepEqual(calls.map(x=>x[0]),['ppp-lex','ppp-form','ppp-form','ppp-dialog','ppp-text','ppp-text','ppp-text','ppp-text','ppp-text']);
 A.equal(imageCalls,0,'text generation never calls image provider');
 await p.locator('[data-scene-phase="lex"] summary').click();
 await p.getByRole('button',{name:'詞彙教學：生成這階段的圖'}).click();
 await p.waitForFunction(()=>document.querySelector('#slide-scene-note').textContent.includes('本批已結束'));
 A.equal(await p.evaluate(()=>unit.slides.length),expectedSlides,'failed illustration does not hide completed text');
 A.equal(imageCalls,1);
 imageBlocked=false;
 await p.getByRole('button',{name:'詞彙教學：續做這階段未完成的圖'}).click();
 await p.waitForFunction(n=>unit.slides.filter(s=>s.lessonTiming.phaseId==='ppp-lex'&&(s.image||s.imageId)).length===n,lexCount);
 A.equal(imageCalls,2);
 A.equal(await p.evaluate(()=>unit.slides.filter(s=>!!(s.image||s.imageId)).length),lexCount,'other stages are not charged');
 await p.reload();await login();
 await p.waitForFunction(([count,images])=>unit.slides.length===count&&unit.slides.filter(s=>!!(s.image||s.imageId)).length===images,[expectedSlides,lexCount]);
 await p.evaluate(()=>{prepShow(4,false)});
 await p.locator('[data-scene-phase="form"] summary').click();
 await p.getByRole('button',{name:'句型教學：生成這階段的圖'}).click();
 await p.waitForFunction(n=>unit.slides.filter(s=>s.lessonTiming.phaseId==='ppp-form'&&(s.image||s.imageId)).length===n,formCount);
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
 // Right arrow advances fixed continuation screens before the next original page.
 await p.waitForFunction(()=>Number(document.querySelector('.classroom-screen-nav')?.dataset.screenCount)>0);
 await p.waitForTimeout(250);
 await modal.locator('[data-class-next]').focus();
 let moved=false;for(let i=0;i<20;i++){
  const screen=Number(await modal.locator('.classroom-screen-nav').getAttribute('data-screen-index'));
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(30);
  const current=await modal.locator('h2').innerText();
  if(current===before[1]){moved=true;break}
  A.equal(current,before[0]);A.ok(Number(await modal.locator('.classroom-screen-nav').getAttribute('data-screen-index'))>screen,'must advance a continuation screen');
 }
 A.equal(moved,true,'exact original next slide reached by keyboard');
 await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
 await p.evaluate(()=>{$('title').value='新測試課程';});
 rate=true;
 await p.evaluate(()=>prepShow(4,false));
 await p.locator('#generate').click();
 await p.waitForFunction(()=>document.querySelector('#slide-feedback').textContent.includes('24 小時用量'),{},{timeout:20000});
 A.equal(calls.length,10);
 A.equal(await p.evaluate(()=>unit.slides.length),expectedSlides); A.deepEqual(faults,[]);
 console.log('PASS: quality repaired one slot; simulated service failure and reload restored 3 teaching sections; only missing section retried, applied text before images, recovered from mock image failure and reloaded completed pictures, reused image across stages, reorder, quota stops without extra requests, untouched fixture and no release');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
