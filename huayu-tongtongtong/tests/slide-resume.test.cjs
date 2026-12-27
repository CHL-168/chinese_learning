const A=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../launch.html'),'utf8');
const fixture={title:'寒假計畫',level:'A2',tbcl:'3',goals:[],source:'',slides:[],study:[],exam:[]};
const app='https://slides-isolated.test/', calls=[], faults=[], stored=new Map(),registered=new Map(),draftId='44444444-4444-4444-8444-444444444444';let draft=null,revision=0;
let lexBlocked=true,formBlocked=true,formProductionBlocked=true,sectionBlocked=true, readbackBlocked=false, imageBlocked=false, imageCalls=0, rate=false, mode='retry';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/RicAAAAASUVORK5CYII=';
const {fixtureSlides}=require('./support/ppp-mock.cjs');
function slides(parameter){
 return fixtureSlides(parameter,{forceMissing:(slot,step)=>lexBlocked&&parameter.phase.id==='ppp-lex'&&step===2});
}

(async()=>{
 const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 let p;
 const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
 try{
 const fixtureRoute=async r=>{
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
  else if(path.endsWith('_material_library'))json={items:[]};
  else if(path.endsWith('_material_packages'))json=[];
  else if(path.endsWith('/huayu-teaching-draft')){
   A.equal(await p.evaluate(()=>beginPrepBatch(unit,'study-audio')),null,'each paid classroom block holds the shared prep lease');
   calls.push([body.phase.id,body.phase.slots.map(s=>s.id)]);
   if(rate){status=429;json={code:'teacher_limit',error:'已達用量上限'};}
   else if(body.phase.id==='ppp-form'&&formBlocked&&body.phase.slots.some(s=>s.step===2)){status=502;json={code:'upstream_unavailable',error:'無回應'};}
   else if(body.phase.id==='ppp-form'&&formProductionBlocked&&body.phase.slots.some(s=>s.step===3)){status=502;json={code:'upstream_unavailable',error:'無回應'};}
   else if(body.phase.id==='ppp-text'&&sectionBlocked&&body.phase.slots.some(s=>s.step===2)){
    status=502;json={code:'upstream_unavailable',error:'無回應'};
   }else json=slides(body);
  }
  else if(path.endsWith('_slide_image_storage_status'))json={ok:true,bucket:'huayu-slide-scenes',maxImageBytes:1048576,maxDraftBytes:16000000};
  else if(path.endsWith('_slide_image_asset')){
   if(body.p_action==='register'){registered.set(body.p_id,body.p_path);json={ok:true,id:body.p_id,path:body.p_path};}
   else if(body.p_action==='resolve')json={ok:true,assets:body.p_ids.filter(id=>registered.has(id)).map(id=>({id,path:registered.get(id)}))};
   else json={ok:true,assets:[]};
  }
  else if(path.endsWith('_prep_drafts')){
   if(body.p_action==='save'){A.equal(body.p_revision,revision||null);A.equal(body.p_id,revision?draftId:null);draft=structuredClone(body.p_data);json={id:draftId,revision:++revision};}
   else if(body.p_action==='read'){if(readbackBlocked&&Object.keys(draft?.unit?.slideDraftCheckpoint?.value?.blocks||{}).length>=3){status=502;json={error:'讀回失敗'};}else json={id:draftId,revision,snapshot:draft};}
   else json={items:draft?[{id:draftId,title:'寒假計畫',step:4,revision}]:[]};
  }
  else if(path.endsWith('/huayu-slide-media')){imageCalls++;status=imageBlocked?502:200;json=imageBlocked?{}:{image};}
  else if(path.endsWith('_save')||path.endsWith('_publish'))throw Error('unexpected write '+path);
  return r.fulfill({status,json,headers:cors});
 };
 async function freshPage(){const page=await b.newPage({viewport:{width:390,height:850}});page.setDefaultTimeout(12000);page.on('pageerror',e=>faults.push(e.stack));page.on('dialog',d=>d.accept());await page.route('**/*',fixtureRoute);return page;}
 p=await freshPage();
 async function login(){
  if(await p.locator('#who').isVisible()){await p.locator('#who').fill('test@example.test');await p.locator('#pass').fill('fake');await p.locator('#form button').click();}
  await p.locator('#prep-steps').waitFor();
 }
 await p.goto(app);await login();
 const seed=await p.evaluate(()=>{
  active='frozen';unit.title='寒假計畫';unit.source=['【對話】','小青：你想跟朋友搭公車去公園嗎？','和光：如果下雨，我們就在家看書。','---','【篇章】','寒假我要跟朋友坐公車去公園玩。下午我們一起吃飯。','如果下雨，我們就去圖書館。晚上我們回家。','---','【詞彙】','詞語 | 拼音 | 釋義','公車 | gōngchē | bus','公園 | gōngyuán | park','朋友 | péngyou | friend','---','【語法點】','(一) 如果……就……'].join('\n');
  unit.tbcl='3';unit.level='A2';unit.method='溝通型';unit.minutes=100;unit.goals=['能說出計畫','能詢問行程','能改變地點再說'];unit.goal=unit.goals.join('\n');
  unit.slides=[{title:'原簡報',studentTitle:'原簡報',lines:[],vocab:[],questions:[],body:'',sceneDescription:''}];
  syncHeader(true);$('minutes').value='100';planOK=true;sourceReview.checked=sourceReview.parts.map(()=>true);unit.sourceChecked=true;
  tbclReview={key:tbclKey(),approved:true,items:[]};syncTBCL();$('approval').checked=true;prepShow(4,false);storePrepDraft();
  return {goals:goalRows(), method:$('method').value,tbcl:$('tbcl').value};
 });
 A.equal(seed.goals.length,3);console.log('Seed',seed);
 const plan=await p.evaluate(()=>slideMethodBlueprint(unit.method,unit.minutes,unit.goals));
 const expectedSlides=plan.flatMap(x=>x.slots).length,lexCount=plan.filter(x=>x.id==='ppp-lex').flatMap(x=>x.slots).filter(s=>!s.sourceOnly).length,formCount=plan.find(x=>x.id==='ppp-form').slots.length,finishedPhases=plan.slice(0,plan.findIndex(x=>x.id==='ppp-text')).filter(p=>!p.integrated).length;
 // Lexical P1 succeeds; a malformed P2 is blocked before checkpoint/P3.
 await p.locator('#generate').click();await p.waitForFunction(()=>!slideGenerationActive&&document.querySelector('#resume-slide-plan')&&!document.querySelector('#resume-slide-plan').hidden,{},{timeout:42000});
 const lexIds=calls.filter(x=>x[0]==='ppp-lex').map(x=>x[1][0]);A.equal(lexIds.length,2);A.deepEqual(Object.keys(draft.unit.slideDraftCheckpoint.value.blocks),[lexIds[0]]);
 A.equal(await p.evaluate(()=>unit.slides[0].title),'原簡報');
 lexBlocked=false;await p.locator('#generate').click();await p.waitForFunction(()=>!slideGenerationActive&&!document.querySelector('#resume-slide-plan').hidden,{},{timeout:42000});
 const formIds=calls.filter(x=>x[0]==='ppp-form').map(x=>x[1][0]);A.equal(formIds.length,2);A.equal(calls.filter(x=>x[1][0]===lexIds[0]).length,1,'lexical P1 not regenerated');A.equal(calls.filter(x=>x[1][0]===lexIds[1]).length,2,'only malformed lexical P2 repeated');A.deepEqual(Object.keys(draft.unit.slideDraftCheckpoint.value.blocks),[formIds[0]]);
 formBlocked=false;await p.locator('#generate').click();
 await p.waitForFunction(()=>!slideGenerationActive&&document.querySelector('#resume-slide-plan')&&!document.querySelector('#resume-slide-plan').hidden,{},{timeout:42000});
 A.equal(calls.filter(x=>x[1][0]===formIds[0]).length,1,'construction P1 not regenerated');A.equal(calls.filter(x=>x[1][0]===formIds[1]).length,2,'only failed construction P2 repeated');
 const formP3=calls.filter(x=>x[0]==='ppp-form').at(-1)[1][0];A.deepEqual(Object.keys(draft.unit.slideDraftCheckpoint.value.blocks),formIds,'P1 and P2 retained while P3 failed');
 formProductionBlocked=false;await p.locator('#generate').click();await p.waitForFunction(()=>!slideGenerationActive&&document.querySelector('#resume-slide-plan')&&!document.querySelector('#resume-slide-plan').hidden,{},{timeout:42000});
 A.equal(calls.filter(x=>x[1][0]===formIds[0]).length,1);A.equal(calls.filter(x=>x[1][0]===formIds[1]).length,2);A.equal(calls.filter(x=>x[1][0]===formP3).length,2,'only P3 retried after P1/P2 accepted');
 A.equal(await p.evaluate(()=>unit.slides[0].title),'原簡報');
 A.equal(await p.locator('#slide-plan-meter').evaluate(v=>v.value),finishedPhases);
 A.ok(calls.filter(x=>x[0]==='ppp-form').every(x=>x[1].length===1));
 A.deepEqual(calls.filter(x=>x[0]==='ppp-text').map(x=>x[1].length),[1,1,1]);
 const beforeText=calls.filter(x=>x[0]==='ppp-text').map(x=>x[1][0]);
 A.match(await p.locator('#slide-feedback').innerText(),/篇章與表達/);
 const expected=(await p.evaluate(()=>draftCheckpointKey(unit)));
 A.equal(await p.evaluate(async k=>(await draftCheckpoint('read',k)).stages.filter(Boolean).length,expected),finishedPhases);
 A.equal(draft.unit.slideDraftCheckpoint.value.stages.filter(Boolean).length,finishedPhases,'validated phases were durably checkpointed before the service failure');
 A.equal(Object.keys(draft.unit.slideDraftCheckpoint.value.blocks).length,2,'both validated P1 sub-blocks persisted before P2 failure');
 A.deepEqual(Object.keys(draft.unit.slideDraftCheckpoint.value.blocks),beforeText.slice(0,2));
 // Close the entire browser context: a new page has neither IndexedDB nor
 // sessionStorage nor in-memory phases. Resume the existing private draft.
 await p.close();p=await freshPage();await p.goto(app);await login();await p.locator('#prep-material-library').click();await p.getByRole('button',{name:'繼續備課',exact:true}).click();await p.waitForFunction(()=>unit?.slideDraftCheckpoint?.value?.stages?.length>0);
 const data=await p.evaluate(()=>({active,goals:goalRows(),planOK,step:prepAt,tbclApproved:!!tbclReview?.approved}));
 console.log('Restored form',data);
 await p.evaluate(()=>{prepShow(4,false)});
 // A different source/goal/draft identity cannot reuse this private checkpoint.
 const keys=await p.evaluate(async()=>{const old=await draftCheckpointKey(unit),source=await draftCheckpointKey({...unit,source:unit.source+'新句。'}),goal=await draftCheckpointKey({...unit,goals:['不同目標']});const ref=durablePrep;durablePrep={...ref,id:'55555555-5555-4555-8555-555555555555'};const other=await draftCheckpointKey(unit);durablePrep=ref;return [old,source,goal,other];});
 A.equal(new Set(keys).size,4);
 sectionBlocked=false;readbackBlocked=true;imageBlocked=true;
 await p.locator('#generate').click();
 await p.waitForFunction(()=>!slideGenerationActive&&!document.querySelector('#resume-slide-plan').hidden,{},{timeout:42000});
 A.equal(await p.evaluate(()=>unit.slides[0].title),'原簡報');
 A.equal(Object.keys(draft.unit.slideDraftCheckpoint.value.blocks).length,3,'P2 was saved, but unsuccessful readback stops every later paid request');
 A.equal(calls.filter(x=>x[0]==='ppp-text').length,4,'no next P2/P3 was called after readback failure');
 readbackBlocked=false;await p.close();p=await freshPage();await p.goto(app);await login();await p.locator('#prep-material-library').click();await p.getByRole('button',{name:'繼續備課',exact:true}).click();await p.waitForFunction(()=>Object.keys(unit?.slideDraftCheckpoint?.value?.blocks||{}).length===3);
 await p.evaluate(()=>{prepShow(4,false)});await p.locator('#generate').click();
 await p.waitForFunction(n=>unit.slides.length===n&&!slideGenerationActive,expectedSlides,{timeout:42000});A.equal(draft.unit.slides.length,expectedSlides);A.equal(draft.unit.slideDraftCheckpoint,undefined);
 A.ok(calls.filter(x=>x[0]==='ppp-dialog').every(x=>x[1].length===1),'dialogue split into independent blocks');
 const textIds=calls.filter(x=>x[0]==='ppp-text').map(x=>x[1][0]);
 A.equal(textIds.filter(id=>id===beforeText[0]).length,1);A.equal(textIds.filter(id=>id===beforeText[1]).length,1);A.equal(textIds.filter(id=>id===beforeText[2]).length,2,'only failed P2 request repeated');
 const completedCalls=calls.length;
 A.equal(imageCalls,0,'text generation never calls image provider');
 await p.locator('[data-scene-phase="lex"] summary').click();
 await p.getByRole('button',{name:'詞彙教學：生成這階段的圖'}).click();
 await p.waitForFunction(()=>document.querySelector('#slide-scene-note').textContent.includes('本批已結束'));
 A.equal(await p.evaluate(()=>unit.slides.length),expectedSlides,'failed illustration does not hide completed text');
 A.equal(imageCalls,2,'failed batch attempted both required scenes');
 imageBlocked=false;
 await p.getByRole('button',{name:'詞彙教學：續做這階段未完成的圖'}).click();
 await p.waitForFunction(n=>unit.slides.filter(s=>s.lessonTiming.phaseId==='ppp-lex'&&(s.image||s.imageId)).length===n&&!sceneBatchRun,lexCount);
 A.equal(imageCalls,4,'retry both failed scenes; P1/P2 reuse one and P3 gets a new image');
 A.equal(await p.evaluate(()=>unit.slides.filter(s=>!!(s.image||s.imageId)).length),lexCount,'other stages are not charged');
 await p.reload();await login();
 await p.waitForFunction(([count,images])=>unit.slides.length===count&&unit.slides.filter(s=>!!(s.image||s.imageId)).length===images,[expectedSlides,lexCount]);
 await p.evaluate(()=>{prepShow(4,false)});
 await p.locator('[data-scene-phase="form"] summary').click();
 await p.getByRole('button',{name:'句型教學：生成這階段的圖'}).click();
 await p.waitForFunction(n=>unit.slides.filter(s=>s.lessonTiming.phaseId==='ppp-form'&&(s.image||s.imageId)).length===n&&!sceneBatchRun,formCount);
 A.equal(imageCalls,4,'same two images reused in a different phase without another AI request');
 A.equal(calls.length,completedCalls);
 await p.locator('#slide-outline-expand').click();
 const before=await p.evaluate(()=>unit.slides.slice(0,2).map(x=>x.title));
 await p.getByRole('button',{name:'後移第 1 張',exact:true}).click();
 A.deepEqual(await p.evaluate(()=>unit.slides.slice(0,2).map(x=>x.title)),before.reverse());
 await p.locator('#slide-outline-toggle').click();
 await p.evaluate(()=>moveSlide(0));
 await p.locator('#start-classroom').click();
 const modal=p.getByRole('dialog',{name:'課堂簡報'});
 await modal.waitFor();A.match(await modal.locator('[data-class-pos]').innerText(),/^第 1／/);
 const first=await modal.locator('[data-class-jump]').inputValue();A.equal(first,'0');
 await modal.locator('[data-class-next]').focus();await p.keyboard.press('ArrowRight');
 A.equal(await modal.locator('[data-class-jump]').inputValue(),'1');A.match(await modal.locator('[data-class-pos]').innerText(),/^第 2／/);
 await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
 await p.evaluate(()=>{$('title').value='新測試課程';});
 rate=true;
 await p.evaluate(()=>prepShow(4,false));
 await p.locator('#generate').click();
 await p.waitForFunction(()=>document.querySelector('#slide-feedback').textContent.includes('24 小時用量'),{},{timeout:20000});
 A.equal(calls.length,completedCalls+1);
 A.equal(await p.evaluate(()=>unit.slides.length),expectedSlides); A.deepEqual(faults,[]);
 console.log('PASS: quality repaired one slot; simulated service failure and reload restored completed teaching cycles; only missing section retried, applied text before images, recovered from mock image failure and reloaded completed pictures, reused image across stages, reorder, quota stops without extra requests, untouched fixture and no release');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
