const A=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../launch.html'),'utf8');
const fixture={title:'寒假計畫',level:'A2',tbcl:'3',goals:[],source:'',slides:[],study:[],exam:[]};
const app='https://slides-isolated.test/', calls=[], faults=[], stored=new Map(),registered=new Map(),draftId='44444444-4444-4444-8444-444444444444';let draft=null,revision=0;
let lexBlocked=false,formBlocked=true,formProductionBlocked=false,sectionBlocked=false, readbackBlocked=false, imageBlocked=false, imageCalls=0, rate=false, mode='retry';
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
 const groups=await p.evaluate(()=>slideWorkbenchPhaseOrder(slideMethodBlueprint(unit.method,null,A(unit.goals))).map(({group,i})=>[group,i]));
 A.equal(groups.at(-1)[0],'integrated','combined task generated only after the other teaching stages');
 A.equal(await p.locator('#generate-stage-integrated').isDisabled(),true);
 A.match(await p.locator('#slide-generation-workbench').innerText(),/關閉網頁不會持續自動生成/);
 const start=async id=>{await p.locator('#generate-stage-'+id).click();await p.waitForFunction(id=>!slideGenerationActive&&document.querySelector('[data-generation-module="'+id+'"]')?.dataset.generationState==='complete',id,{timeout:100000});};
 await start('lex');
 const lexCalls=calls.slice();
 A.ok(lexCalls.length>0);A.ok(lexCalls.every(x=>x[0]==='ppp-lex'));
 const phaseIndices=groups.filter(([id])=>id==='lex').map(([,i])=>i);
 A.deepEqual(draft.unit.slideDraftCheckpoint.value.stages.flatMap((stage,i)=>stage?.length?[i]:[]),phaseIndices);
 A.equal(await p.evaluate(()=>unit.slides[0].title),'原簡報','unapplied partial preserves previous editing deck');
 A.equal(await p.locator('#apply-completed-stage').isEnabled(),true);
 await p.locator('#apply-completed-stage').click();
 await p.waitForFunction(()=>!slideGenerationActive&&A(unit.slideDraftCheckpoint?.value.appliedPhases).length>0);
 const applied=await p.evaluate(()=>({count:unit.slides.length,phases:[...new Set(unit.slides.map(s=>s.lessonTiming.generationPhaseIndex))]}));
 A.ok(applied.count>0);A.deepEqual(applied.phases,phaseIndices);
 A.deepEqual(draft.unit.slideDraftCheckpoint.value.appliedPhases,phaseIndices);
 A.equal(await p.evaluate(()=>classroomCoverageProblem(unit,unit.slides)===''),false,'full unit release gate still rejects incomplete draft');
 A.equal(imageCalls,0,'text generation does not charge image provider');
 // Edit an adopted page and explicitly persist the changed draft through the real
 // teacher action. Fresh browser context cannot read prior sessionStorage or IDB.
 const edited='老師加上的備課提示（保留）';
 await p.evaluate(edited=>{unit.slides[0].teacherNotes=edited;markSlideEdited();storePrepDraft()},edited);
 await p.evaluate(()=>savePrepAndLeave());
 A.equal(draft.unit.slides[0].teacherNotes,edited);
 await p.close();p=await freshPage();await p.goto(app);await login();await p.locator('#prep-material-library').click();await p.getByRole('button',{name:'繼續備課',exact:true}).click();await p.waitForFunction(()=>A(unit.slideDraftCheckpoint?.value.appliedPhases).length>0);
 await p.evaluate(()=>prepShow(4,false));
 await p.waitForFunction(()=>document.querySelector('[data-generation-module=lex]').dataset.generationState==='complete');
 A.ok(await p.locator('#generate-stage-lex').isDisabled());A.equal(await p.evaluate(()=>unit.slides[0].teacherNotes),edited);
 A.equal(await p.locator('#generate-stage-integrated').isDisabled(),true);
 await p.locator('#generate-stage-form').click();await p.waitForFunction(()=>!slideGenerationActive&&document.querySelector('[data-generation-module=form]').dataset.generationState==='repair',null,{timeout:90000});
 const initialForms=calls.filter(x=>x[0]==='ppp-form');A.equal(initialForms.length,2);A.match(await p.locator('#slide-stage-status-form').innerText(),/待補修/);
 A.deepEqual(calls.filter(x=>x[0]==='ppp-lex'),lexCalls,'selected form does not regenerate lex');
 A.equal(await p.evaluate(()=>unit.slides[0].teacherNotes),edited);
 formBlocked=false;await start('form');
 const firstForm=initialForms[0][1][0];
 A.equal(calls.filter(x=>x[1][0]===firstForm).length,1,'successful form P1 not regenerated on P2 failure');
 await start('dialog');await start('text');
 A.equal(await p.locator('#generate-stage-integrated').isEnabled(),true);
 const beforeFinal=calls.length;
 await p.locator('#generate-stage-integrated').click();
 await p.waitForFunction(()=>!slideGenerationActive&&unit.slideDraftCheckpoint===undefined&&unit.slides.length>0,null,{timeout:100000});
 const final=await p.evaluate(()=>({oldEdit:unit.slides[0].teacherNotes,count:unit.slides.length,gate:classroomCoverageProblem(unit,unit.slides),receipt:!!unit.slideWorkbenchReceipt,indices:unit.slides.map(s=>s.lessonTiming.generationPhaseIndex)}));
 A.equal(final.oldEdit,edited);A.equal(final.count,plan.flatMap(x=>x.slots).length);A.equal(final.gate,'');A.equal(final.receipt,true);
 A.deepEqual(final.indices,[...final.indices].sort((a,b)=>a-b),'canonical phase order despite integrated generation last');
 A.ok(calls.slice(beforeFinal).every(x=>x[0]==='ppp-lex'),'only final integrated requests made last');
 A.equal(imageCalls,0);
 await p.waitForFunction(()=>[...document.querySelectorAll('#slide-generation-workbench .slide-workbench-row')].every(row=>row.dataset.generationState==='complete'));
 A.deepEqual(faults,[]);
 console.log('PASS: actual teacher module buttons, complete-phase adoption, explicitly retained teacher edits across fresh browser and resume, independent form failure, no repeated successful blocks, integrated last, canonical full coverage, no real AI or release');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
