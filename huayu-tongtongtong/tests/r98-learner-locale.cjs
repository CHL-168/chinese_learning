const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),site='https://learner-locale-r98.test/';
const payload=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/learner-aids.json'))),lesson=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json')));
assert.deepEqual(Object.keys(payload.vocab).sort(),lesson.reader.vocab.map(x=>x.w).sort());
assert.equal(Object.keys(payload.vocab).length,31);assert.equal(Object.keys(payload.tasks).length,86);
const allQuestions=new Set(lesson.study.flatMap(x=>[x.prompt,...[...(x.media.material.practice+'\n'+x.media.material.transfer).matchAll(/^問[：:](.*)$/gm)].map(t=>t[1])]));
// Every aid is for a real exact task, with no invented question or answer,
// and the fill-in quiz remains untranslated.
for(const [zh,values] of Object.entries(payload.tasks)){assert(allQuestions.has(zh),zh);assert.deepEqual(Object.keys(values),['en','vi','id','ja']);}
for(const zh of allQuestions)assert(payload.tasks[zh]||/______/.test(zh),zh);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4'};
const expected={vi:{button:'Học',word:'công nghệ',task:'Học sinh và người đi làm',missing:'Chưa có bản dịch'},id:{button:'Belajar',word:'teknologi',task:'Alat apa',missing:'Terjemahan belum'},ja:{button:'学習',word:'科学技術',task:'絵の学生',missing:'確認済みの訳'},en:{button:'Learn',word:'technology',task:'What tools',missing:'No reviewed'}};
const id='11111111-1111-4111-8111-111111111111',attempt='22222222-2222-4222-8222-222222222222',token='a'.repeat(64),jwt='eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({sub:id})).toString('base64url')+'.fixture';
const qa='用這四個詞介紹一次工作情境。',unit={designRevision:1,kind:'vocabulary',title:'詞彙',words:[{w:'預約',py:'yùyuē',tr:'reserve'},{w:'改期',py:'gǎiqī',tr:'reschedule'}],learning:{instruction:'先觀察情境及示範，留意目標語言如何運用。',instructionEn:'Observe the situation and examples and notice how the target language is used.',modelLines:[{zh:'請先預約，需要時可以改期。'}]},practice:{instruction:'先自己回答，再看或聽參考說法；需要時重播。',instructionEn:'Answer independently before viewing or listening to the example. Replay as needed.'},production:{task:qa,instructionEn:'Use these four words to introduce one work situation.',instructionAid:{base:qa,values:{vi:'Dùng bốn từ này để giới thiệu một tình huống làm việc.'}},reference:'先預約，再改期。',checklist:['意思清楚']},assessment:{items:[{id:'check-1',kind:'single-choice',prompt:'哪句話適合？',options:['請先預約。','謝謝。'],correct:0,feedback:'依情境回答。'}]}};
const synthetic={kind:'study',title:'安排工作',level:'B1',goals:['安排事情'],reader:{lines:[{zh:'請先預約，需要時可以改期。'}],vocab:[{w:'預約',py:'yùyuē',tr:'reserve',gloss:{context:'請先預約，需要時可以改期。',values:{en:'reserve',vi:'đặt lịch'}}},{w:'改期',py:'gǎiqī',tr:'reschedule'}],grammar:[],learningPlan:[{id:'vocabulary-1-test',kind:'vocabulary',title:'安排工作',words:['預約','改期'],lineIndices:[0],examples:[],minutes:4,practicePrompt:'你會怎麼安排？'}]},items:[{studyCoverageId:'vocabulary-1-test',prompt:'你會怎麼安排？',example:'先預約。',studyUnit:unit}]};
(async()=>{const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});try{
 for(const [width,height] of [[390,844],[820,1180],[1440,900]]){
  const p=await browser.newPage({viewport:{width,height}}),errors=[],remote=[],posts=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url());if(u.origin===new URL(site).origin){if(req.method()!=='GET'){posts.push(u.pathname);return r.abort();}const file=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404});return r.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});}
   remote.push(u.pathname);return r.abort();
  });
  await p.goto(site+'launch.html#guest-demo');await p.locator('#public-b1-study').waitFor();
  for(const locale of ['vi','id','ja','en']){
   await p.locator('#aom-interface-language').selectOption(locale);await p.locator('#public-b1-study').click();const host=p.locator('#study-journey');const entry=host.locator('[data-journey-module=vocabulary]');await entry.waitFor();await entry.click();const dialog=host.locator('.j-step-dialog[open]'),screen=dialog.locator('.j-screen:not([hidden])');await dialog.waitFor();
   const found=dialog.locator('[data-study-task-aid]').filter({hasText:expected[locale].task});assert(await found.count()>=1);
   // Find the actual model or practice screen containing exact translated aid,
   // regardless of revised screen sequence.
   await p.waitForFunction(()=>document.querySelector('.j-step-dialog .j-screen:not([hidden])'));
   let step=0;while(!await screen.locator('[data-study-task-aid]').filter({hasText:expected[locale].task}).count()&&step++<30)await dialog.locator('[data-journey-screen-next]').click();
   assert(await screen.locator('[data-study-task-aid]').filter({hasText:expected[locale].task}).first().isVisible());assert.equal(await screen.locator('[data-study-task-aid]').filter({hasText:expected[locale].task}).first().getAttribute('lang'),locale);
   // Use the first available target gloss control in this screen or a nearby
   // vocabulary screen. Do not replace Chinese target labels in the DOM.
   const all=await p.evaluate(()=>({gloss:publicB1Guest.reader.vocab[0].gloss.values,original:publicB1Guest.reader.lines.map(x=>x.zh)}));assert.equal(all.gloss[locale],payload.vocab['科技'][locale]);assert.deepEqual(all.original,lesson.reader.lines.map(x=>x.zh));
   const keyword=screen.locator('[data-journey-cycle-keyword="科技"],[data-journey-keyword="科技"]').first();if(await keyword.count()){assert.equal(await keyword.innerText(),'科技');const cls=await keyword.getAttribute('class');if(!cls.includes('j-direct-word')){await keyword.click();const tip=screen.locator('.journey-word-tooltip:not([hidden])').first();await tip.waitFor();assert((await tip.innerText()).includes(expected[locale].word));assert.equal(await tip.getAttribute('lang'),locale);await keyword.click();}}
   // Fixed canvas and navigation must remain within viewport after locale switch.
   const bounds=await dialog.evaluate(d=>({box:d.getBoundingClientRect().toJSON(),footer:d.querySelector('.j-step-footer').getBoundingClientRect().toJSON(),client:d.clientWidth,scroll:d.scrollWidth}));assert(bounds.box.width<=width+1&&bounds.footer.bottom<=height+1&&bounds.scroll<=bounds.client+1,JSON.stringify(bounds));
   await dialog.locator('[data-journey-home]').click();await p.locator('#teacher-preview-exit').click();
  }
  assert.deepEqual(remote,[]);assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);
  console.log('PASS public learner multilingual task/vocab + fixed viewport:',width);
  await p.close();
 }
 // Registered student actually enters the mocked backend route with immutable
 // approved study-unit data. All network requests remain intercepted.
 const p=await browser.newPage({viewport:{width:390,height:844}});const errors=[],ai=[];p.on('pageerror',e=>errors.push(e.message));const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
 await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.origin===new URL(site).origin){const file=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404});return r.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});}
  if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});if(u.pathname.includes('/functions/')){ai.push(u.pathname);return r.abort();}
  const op=u.pathname.split('/').at(-1);let json={ok:true,items:[]};
  if(op==='token')json={access_token:jwt,user:{id}};
  else if(op==='huayu_launch_open')json=synthetic;
  else if(op==='huayu_launch_attempts'){const row={id:attempt,number:1,done:false,step:1};json={ok:true,current:row,attempts:[row],maximum:12};}
  else if(op==='huayu_launch_study_resume')json={ok:true,work_id:attempt,rev:0,cursor:0,answers:{},done:false};
  else if(op==='huayu_launch_study_learning')json={ok:true,unit:id,rev:0,route:null,results:[]};
  else if(op==='huayu_launch_study_media')json={ok:true,configured:true,enabled:false,options:[]};
  else if(op==='huayu_launch_attempt_progress')json={ok:true,done:false,step:1};
  return r.fulfill({headers,json});
 });
 await p.goto(site+'launch.html#a='+token);await p.locator('#who').fill('h000000000000001');await p.locator('#pass').fill('fixture');await p.locator('#form button').click();const host=p.locator('#study-journey');await host.locator('[data-journey-module=vocabulary]').waitFor();
 await p.locator('#aom-interface-language').selectOption('vi');
 await host.locator('[data-journey-module=vocabulary]').click();const dlg=host.locator('.j-step-dialog[open]');await dlg.waitFor();
 const direct=dlg.locator('.j-direct-gloss');assert(await direct.count()>=2);assert((await direct.allTextContents()).some(x=>x.includes('đặt lịch')));assert((await direct.allTextContents()).some(x=>x.includes(expected.vi.missing)));assert(!(await direct.allTextContents()).some(x=>x.includes('reschedule')));
 const production=dlg.locator('[data-study-task-aid]').filter({hasText:'Dùng bốn từ này'});assert(await production.count()>=1);assert.equal(await production.first().getAttribute('lang'),'vi');
 // Exact source matching and explicit language fallback tested independently
 // on the student runtime with no backend calls; stale or invalid translation
 // does not appear under the chosen locale.
 const check=await p.evaluate(()=>{const x=studyTaskAidNode('新任務',{base:'舊任務',values:{vi:'Sai nội dung.'}},'New task.');return{value:x.textContent,lang:x.lang,fallback:x.querySelector('.j-task-fallback')?.lang,missing:studyTaskAidClean('新任務',{base:'舊任務',values:{vi:'Sai'}})}});assert(check.value.includes(expected.vi.missing));assert(!check.value.includes('Sai'));assert.equal(check.fallback,'en');assert.equal(check.missing,null);
 const request=await p.evaluate(()=>{
  const base='請用「不論……都……」描述工作習慣。',item={studyCoverageId:'structure-test',studyUnit:{learning:{targetStructure:'不論……都……'},production:{task:base,reference:'REFERENCE_NOT_TO_SEND'}}};
  const d={level:'B1',source:'PRIVATE_SOURCE_NOT_TO_SEND',study:[item]},a=studyTaskAidRequest(d,item,'production','vi',base);
  const field=(text,tr)=>({fields:[{id:'task_production',text,tr}]});
  return {payload:a.payload,targets:a.targets,ok:studyTaskAidResult(field(base,'Hãy dùng 「不論……都……」 để mô tả thói quen làm việc.'),'production','vi',base,a.targets),badTarget:studyTaskAidResult(field(base,'Hãy mô tả thói quen làm việc.'),'production','vi',base,a.targets),stale:studyTaskAidResult(field('舊任務','Hãy dùng 「不論……都……」.'),'production','vi',base,a.targets)};
 });
 assert.deepEqual(request.targets,['不論……都……']);assert.equal(request.payload.fields.length,1);assert(!JSON.stringify(request.payload).includes('PRIVATE_SOURCE_NOT_TO_SEND'));assert(!JSON.stringify(request.payload).includes('REFERENCE_NOT_TO_SEND'));assert(request.ok.includes('不論……都……'));assert.equal(request.badTarget,'');assert.equal(request.stale,'');
 assert.deepEqual(ai,[]);assert.deepEqual(errors,[]);console.log('PASS authenticated learner exact-base tasks, requested vocabulary help, missing-language fallback and no student AI API');
 await p.close();
 // Exercise the teacher's real self-study author page and optional, single
 // stage AI-aid action. Model results are intercepted and deterministic.
 const t=await browser.newPage({viewport:{width:1280,height:900}});const teacherRequests=[];let responseMode='bad';const teachErrors=[];
 t.on('pageerror',e=>teachErrors.push(e.message));t.on('dialog',async dlg=>dlg.accept());
 await t.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());if(u.origin===new URL(site).origin){const file=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404});return route.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});}
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  const op=u.pathname.split('/').at(-1);let json={ok:true,items:[]};
  if(op==='token')json={access_token:jwt,user:{id}};
  else if(op.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
  else if(op.endsWith('_history'))json={classes:[],assignments:[],work:[]};
  else if(op.endsWith('_snapshot_list'))json=[];
  else if(op==='huayu-teaching-draft'){
   const f=req.postDataJSON();teacherRequests.push(f);
   const input=f.fields[0];const tr=responseMode==='bad'?'Hãy mô tả công việc.':'Hãy dùng 「不論……都……」 để mô tả công việc.';
   json={fields:[{id:input.id,text:input.text,tr}]};
  }
  return route.fulfill({headers,json});
 });
 await t.goto(site+'launch.html');await t.locator('#who').fill('teacher@fixture.test');await t.locator('#pass').fill('fixture');await t.locator('#form button').click();await t.locator('[data-staff-tab="study"]').waitFor();
 await t.evaluate(sample=>{
  const item=structuredClone(sample.items[0]);item.reader=sample.reader;item.studyUnit.production={task:'請用「不論……都……」描述工作。',instructionEn:'Use 「不論……都……」 to describe work.',checklist:['意思清楚'],reference:'REFERENCE_NOT_TO_SEND'};item.studyUnit.learning.targetStructure='不論……都……';
  unit={...unit,title:'安排工作',level:'B1',tbcl:4,source:'PRIVATE_SOURCE_NOT_TO_SEND',sourceChecked:true,tbclConfirmed:true,goals:['安排工作'],slides:[],study:[item],exam:[]};if($('source'))$('source').value=unit.source;showStage('study');renderItems();
 },synthetic);
 const editor=t.locator('#study-edits .study-task-aid-editor').first();await editor.waitFor({state:'attached'});await editor.locator('summary').click();
 const field=editor.locator('fieldset').filter({hasText:'運用任務'});const selector=field.locator('select'),vi=field.locator('[data-study-task-lang=vi]'),gen=field.getByRole('button',{name:'AI 補本階段所選語言草稿'});await selector.selectOption('vi');
 await gen.click();await field.getByRole('status').filter({hasText:'沒有取得與原任務'}).waitFor();assert.equal(await vi.inputValue(),'');assert.equal(teacherRequests.length,1);
 responseMode='good';await gen.click();await t.waitForFunction(()=>document.querySelector('[data-study-task-phase=production][data-study-task-lang=vi]')?.value.includes('不論……都……'));assert.equal(teacherRequests.length,2);
 const before=await t.evaluate(()=>unit.study[0].studyUnit.production.instructionAid);assert.equal(before,undefined);
 await gen.click();await field.getByRole('status').filter({hasText:'不重複生成'}).waitFor();assert.equal(teacherRequests.length,2);
 await field.getByRole('button',{name:'確認本階段任務翻譯'}).click();await field.getByRole('status').filter({hasText:'已儲存'}).waitFor();
 const applied=await t.evaluate(()=>({aid:unit.study[0].studyUnit.production.instructionAid,reviewed:$('reviewed').checked}));
 assert.equal(applied.aid.base,'請用「不論……都……」描述工作。');assert(applied.aid.values.vi.includes('不論……都……'));assert.equal(applied.reviewed,false);
 assert(teacherRequests.every(x=>x.fields.length===1&&x.fields[0].text==='請用「不論……都……」描述工作。'&&x.translationLanguage==='vi'&&!JSON.stringify(x).includes('PRIVATE_SOURCE_NOT_TO_SEND')&&!JSON.stringify(x).includes('REFERENCE_NOT_TO_SEND')));
 assert.deepEqual(teachErrors,[]);console.log('PASS teacher self-study editor optional AI request: one exact task, failed target rejected, draft protected, explicit review before storage');
 await t.close();
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
