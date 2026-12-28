// Teacher entry: required goal confirmation, concise 3P plan, preview-first
// layout and per-page teacher guide/full plan. Synthetic local fixture only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=path.join(__dirname,'..'),html=fs.readFileSync(path.join(base,'launch.html'),'utf8'),origin='https://prep-teacher-sequence.test/',teacher='11111111-1111-4111-8111-111111111111';
const source='【詞彙】\n生詞 | 拼音 | 釋義\n公園 | gōngyuán | park\n圖書館 | túshūguǎn | library\n---\n【語法點】\n(一) 如果……就……\n---\n【對話】\n小青：如果下雨，你就去哪裡？\n小明：如果下雨，我就去圖書館。\n---\n【篇章】\n明天我們去公園看書。如果下雨，我們就去圖書館。下午大家一起討論旅行，並決定下次見面的時間。';
const slides=[
 {title:'教師示範頁',studentTitle:'如果下雨',studentTask:'',body:'保留完整備註甲。',teacherNotes:'教師教學備註甲。',teacherGuide:{lead:'教師先指圖，示範構式。',steps:['先指出下雨情境。','教師示範完整句子。']},lines:[{zh:'如果下雨，我就去圖書館。',sp:'',py:'',tr:''}],vocab:[],questions:[{prompt:'如果下雨，你會去哪裡？',answer:'如果下雨，我就去圖書館。'}],lessonTiming:{method:'構式型',phase:'句型構式・呈現',phaseId:'ppp-form',stage:'P1',goalIndex:0,goalRef:'能安排週末活動',ruleRevision:3}},
 {title:'平行任務頁',studentTitle:'安排新行程',studentTask:'請向同伴說明週末安排。',body:'保留完整備註乙。',teacherNotes:'教師教學備註乙。',teacherGuide:{lead:'教師交代角色和目的。',steps:['學生先想，再自主說明。']},lines:[],vocab:[],questions:[{prompt:'週末你想做什麼？',answer:'我想先去公園。'}],lessonTiming:{method:'構式型',phase:'情境詞彙・產出',phaseId:'ppp-lex',stage:'P3',goalIndex:0,goalRef:'能安排週末活動',ruleRevision:3}}
];
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const ctx=await b.newContext({viewport,acceptDownloads:true}),p=await ctx.newPage(),errors=[],writes=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
  await p.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url()),op=u.pathname.split('/').pop().replace('huayu_launch_','');
   if(u.href===origin)return r.fulfill({body:html,contentType:'text/html'});
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,origin))return;
   if(u.origin===new URL(origin).origin){const f=path.join(base,decodeURIComponent(u.pathname));if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});}
   if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   const a=req.postDataJSON()||{};let json={ok:true};
   if(op==='token')json={access_token:'fixture',user:{id:teacher}};
   else if(op==='dashboard')json={allowed:true,units:[],learners:[],links:[],work:[]};
   else if(op==='history')json={classes:[],assignments:[],work:[]};
   else if(op==='snapshot_list'||op==='material_packages')json=[];
   else if(op==='library_archive')json={items:[],ids:[]};
   else if(op==='class_links')json={links:[]};
   else if(op==='rate_status')json={teacher:0,teacher_limit:500,site:0,site_limit:3000};
   else if(op.includes('huayu-')||op==='save'||['save','discard','publish'].includes(a.p_action)){writes.push([op,a.p_action]);throw Error('No AI or private writes in this fixture');}
   return r.fulfill({headers,json});
  });
  await p.goto(origin);await p.locator('#who').fill('teacher@example.test');await p.locator('#pass').fill('fixture');await p.locator('#form button').click();await p.locator('#prep-steps').waitFor();assert.equal(await p.locator('#tbcl').inputValue(),'');
  await p.evaluate(source=>{newSource(source,'週末原創教材');sourceReview.checked=sourceReview.parts.map(()=>true);drawSourceReview();$('tbcl').value='3';adjustGoals(['能安排週末活動']);$('method').value='構式型';takeHeader();},source);
  await p.locator('[data-prep-next="2"]').first().click();await p.locator('#prep-step-2').waitFor({state:'visible'});
  await p.locator('#tbcl').selectOption('');await p.locator('#approval').click();assert.equal(await p.locator('#approval').isChecked(),false);assert.match(await p.locator('#approval-hint').innerText(),/選擇.*級別/);await p.locator('#tbcl').selectOption('3');
  await p.locator('#prep-step-2 [data-prep-next="3"]').click();
  assert.equal(await p.evaluate(()=>document.activeElement.id),'approval');assert.equal(await p.locator('#goal-confirmation').getAttribute('data-state'),'required');assert.match(await p.locator('#approval-hint').innerText(),/先勾選/);assert.equal(await p.evaluate(()=>prepAt),2);
  if(process.env.HUAYU_PREP_SHOTS)await p.screenshot({path:path.join(process.env.HUAYU_PREP_SHOTS,'goal-confirm-'+viewport.width+'.png')});
  await p.locator('#approval').check();assert.equal(await p.locator('#goal-confirmation').getAttribute('data-state'),'confirmed');
  await p.locator('#skip-tbcl').click();await p.locator('#prep-step-2 [data-prep-next="3"]').click();await p.locator('#prep-step-3').waitFor({state:'visible'});
  const flow=p.locator('#prep-pace');assert.match(await flow.innerText(),/教學流程/);
  assert.deepEqual(await flow.locator('.teaching-flow-module h5').allTextContents(),['詞彙','構式','對話','篇章']);
  assert(await flow.getByText('P1 呈現',{exact:true}).count());assert(await flow.getByText('P2 練習',{exact:true}).count());assert(await flow.getByText('P3 產出',{exact:true}).count());
  assert.equal(await flow.getByText(/不預先提供參考答案|本循環必須教的已核對目標/).count(),0);
  // Explicit method-specific contract: render supplied teacherStep, never action.
  assert.deepEqual(await p.evaluate(()=>{const host=document.createElement('div');renderContentPlan(host,[{id:'ppp-form',title:'測試',targets:['如果……就……'],slots:[{kind:0,teacherStep:'用同一圖示示範功能。',action:'不得呈現的內部長規則'},{kind:1,teacherStep:'請學生根據圖示回答。',action:'不得呈現的內部長規則'},{kind:1,teacherStep:'請學生根據圖示回答。',action:'另一個內部長規則'}]}]);return [...host.querySelectorAll('.teaching-flow-cycle p')].map(x=>x.textContent);}),['用同一圖示示範功能。','請學生根據圖示回答。']);
  if(process.env.HUAYU_PREP_SHOTS)await p.screenshot({path:path.join(process.env.HUAYU_PREP_SHOTS,'teaching-flow-'+viewport.width+'.png')});
  await p.getByRole('button',{name:'確認教學內容架構 → 教案與簡報'}).click();await p.locator('#prep-step-4').waitFor({state:'visible'});
  await p.evaluate(slides=>{unit.slides=slides;deckIndex=0;renderItems();drawDeck();},slides);
  assert.equal(await p.locator('#materials').evaluate(e=>!!(e.compareDocumentPosition(document.querySelector('#prep-lesson-plan'))&Node.DOCUMENT_POSITION_FOLLOWING)),true);
  assert.equal(await p.locator('#materials').evaluate(e=>!!(e.compareDocumentPosition(document.querySelector('#slide-scene-board'))&Node.DOCUMENT_POSITION_FOLLOWING)),true);
  assert(await p.locator('#slide-live-preview').isVisible());
  assert.equal(await p.locator('#prep-lesson-plan').getByText(/完整備註甲|完整備註乙/).count(),0);
  const guide=p.locator('#slide-teacher-guide');assert(await guide.isVisible());assert.deepEqual(await guide.locator('h5').allTextContents(),['教師如何引導','學生如何回應','參考回答']);assert.match(await guide.innerText(),/先指圖/);assert.match(await guide.innerText(),/如果下雨，我就去圖書館/);
  if(process.env.HUAYU_PREP_SHOTS){await guide.scrollIntoViewIfNeeded();await p.screenshot({path:path.join(process.env.HUAYU_PREP_SHOTS,'slide-guide-'+viewport.width+'.png')});}
  await p.locator('#next-slide').click();assert.match(await guide.innerText(),/請向同伴說明週末安排/);assert.match(await guide.innerText(),/我想先去公園/);
  await p.locator('#open-full-lesson-plan').click();const dialog=p.locator('#full-lesson-plan-dialog');await dialog.waitFor({state:'visible'});assert.equal(await dialog.locator('.lesson-plan-page').count(),2);assert.match(await dialog.innerText(),/完整備註甲/);assert.match(await dialog.innerText(),/完整備註乙/);assert.match(await dialog.innerText(),/教學法：構式型/);
  if(process.env.HUAYU_PREP_SHOTS)await p.screenshot({path:path.join(process.env.HUAYU_PREP_SHOTS,'full-plan-'+viewport.width+'.png')});
  const downloadPromise=p.waitForEvent('download');await dialog.getByRole('button',{name:'下載教案（HTML）'}).click();const download=await downloadPromise;const output=fs.readFileSync(await download.path(),'utf8');assert.match(output,/完整備註甲/);assert.match(output,/完整備註乙/);assert.match(output,/我想先去公園/);assert.equal(download.suggestedFilename(),'教師教案.html');
  await dialog.getByRole('button',{name:'在簡報編輯器開啟這一張'}).first().click();assert.equal(await dialog.count(),0);assert.equal(await p.evaluate(()=>deckIndex),0);
  const tools=p.locator('#slide-teacher-tools');await tools.locator(':scope>summary').click();assert(await tools.locator('#add-slide-page').isVisible());
  const measure=await p.evaluate(()=>({wide:document.documentElement.scrollWidth-innerWidth}));assert(measure.wide<=1,JSON.stringify(measure));assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
  console.log('PASS teacher prep '+viewport.width+'px: required focus, concise 3P, preview first, visible three-part guide, current page, full separate plan download and jump, intact page controls, no AI/private writes.');
  // Actual public demo label describes showcase focus without changing data.
  const guest=await ctx.newPage();const external=[],post=[];await guest.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.origin!==new URL(origin).origin){external.push(u.href);return r.abort()}if(req.method()!=='GET'){post.push(u.href);return r.abort()}if(u.pathname==='/')return r.fulfill({body:html,contentType:'text/html'});const f=path.join(base,decodeURIComponent(u.pathname));if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404});});
  await guest.goto(origin+'#guest-demo');await guest.locator('#public-b1-method-focus').waitFor();assert.match(await guest.locator('#public-b1-method-focus').innerText(),/構式導向教學示範/);assert.equal(await guest.evaluate(()=>publicB1Guest.slides[0].lessonTiming.method),'溝通型');assert.deepEqual(external,[]);assert.deepEqual(post,[]);await ctx.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
