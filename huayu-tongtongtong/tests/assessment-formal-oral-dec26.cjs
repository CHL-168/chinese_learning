const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const site='https://assessment-oral-fixture.test/launch.html',html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8'),invite='a'.repeat(64),id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0'),work=id(1),uid=id(2);
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'*'};
const items=[{type:'reading',stimulus:'小明今天到學校。',prompt:'小明去了哪裡？',options:['學校','公園']},{type:'speaking',stimulus:'週末的活動',prompt:'說一說你的週末。'}];
async function run(cached=false){const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});try{
 const p=await b.newPage({viewport:{width:820,height:1180}}),errors=[],commits=[],rpcCalls=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
 let cursor=0,done=false,graded=false,clip=null;
 const state=()=>({ok:true,work_id:work,next_index:cursor,total:2,ready:cursor===2,done,score:done?1:null,notes:done?[{type:'reading',selected:'學校',selectedIndex:0,correct:'學校',correctIndex:0,review:{prompt:items[0].prompt,stimulus:items[0].stimulus,options:items[0].options,reason:'小明到學校。'}},{type:'speaking',review:{prompt:items[1].prompt,stimulus:items[1].stimulus}}]:[]});
 await p.route('**/*',async r=>{
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,site))return;
  const u=new URL(r.request().url());if(u.href===site)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  assert.equal(u.hostname,'gwfgsooznfdhouzvyjnl.supabase.co');
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  const a=r.request().postDataJSON()||{},op=u.pathname.split('/').pop();rpcCalls.push([op,a.p_action]);let json={ok:true};
  if(op==='token')json={access_token:'fixture',user:{id:uid}};
  if(op.endsWith('_open'))json={kind:'exam',title:'評量測試',level:'B1',items};
  if(op.endsWith('_activity_media_asset'))json={ok:true,media:{},assets:[]};
  if(op.endsWith('_attempts'))json=a.p_action==='result'?state():{ok:true,current:{id:work,number:1,done},attempts:[],...state()};
  if(op.endsWith('_item_review'))json={ok:true,work_id:work,items:clip?[{index:1,has_clip:true,...(graded?{score:0,feedback:'已評閱'}:{})}]:[]};
  if(op.endsWith('_exam_forward')){
   if(a.p_action==='commit'){assert.equal(a.p_index,cursor);assert.equal(done,false);if(cursor===0)assert.equal(a.p_choice,0);else{assert(a.p_clip.startsWith('data:audio/'));clip=a.p_clip;}commits.push(cursor++);}
   if(a.p_action==='submit'){assert.equal(cursor,2);done=true;}
   json=state();
  }
  return r.fulfill({headers,json});
 });
 await p.goto(site+'#a='+invite);await p.locator('#who').fill('h000000000000001');await p.locator('#pass').fill('fixture');await p.getByRole('button',{name:'登入',exact:true}).click();await p.locator('#begin').click();
 await p.locator('[name=choice]').first().check();assert.equal(await p.locator('.exam-answer-receipt').count(),0);await p.locator('#go').click();
 await p.locator('#record').waitFor();
 assert.deepEqual(await p.evaluate(()=>[assessmentRecordingSeconds({tocflType:'a-speak-answer'},'A1'),assessmentRecordingSeconds({tocflType:'a-speak-experience'},'A2'),assessmentRecordingSeconds({tocflType:'b-speak-experience'},'B1'),assessmentRecordingSeconds({tocflType:'b-speak-opinion'},'B2')]),[30,45,60,90]);
 assert.match(await p.locator('#assessment-scroll').innerText(),/錄音最長 60 秒/);await p.locator('#record').click();await p.locator('#record[data-recording=true]').waitFor();assert(await p.locator('#stop').isEnabled());assert.equal(await p.locator('#back').count(),0);
 if(cached){
  await p.waitForFunction(()=>!document.querySelector('#go').disabled);const calls=rpcCalls.length;
  await p.evaluate(()=>{window.activeTracks=mic.stream.getTracks();window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))});
  await p.locator('#exam-page-return').waitFor();assert(await p.getByRole('button',{name:'重新開啟評量',exact:true}).isVisible());
  assert(await p.locator('#go').isDisabled());assert(await p.locator('#voice-confirm').isDisabled());
  assert(await p.evaluate(()=>activeTracks.every(t=>t.readyState==='ended')&&mic===null&&!mediaPromise));
  await p.waitForTimeout(400);assert.equal(rpcCalls.length,calls);assert.deepEqual(commits,[0]);assert.equal(cursor,1);assert.equal(clip,null);assert.equal(done,false);assert.deepEqual(errors,[]);
  console.log('PASS formal cached return stops active microphone without upload or additional requests; previous confirmed answer and server cursor preserved; no auto-reload or re-reservation.');return;
 }
 if(process.env.HUAYU_R98_FULL_RECORD){
  const started=Date.now();await p.waitForTimeout(24000);assert.equal(await p.locator('#record').getAttribute('data-recording'),'true');
  await p.locator('#playback').waitFor({timeout:50000});assert(Date.now()-started>=59000);
  await p.locator('#playback').evaluate(async a=>{await a.play()});await p.waitForFunction(()=>document.querySelector('#playback')?.currentTime>0.05);await p.locator('#playback').evaluate(a=>a.pause());
 }else{await p.waitForTimeout(1200);await p.locator('#stop').click();await p.locator('#playback').waitFor();}
 await p.waitForFunction(()=>!document.querySelector('#voice-confirm').disabled);
 await p.locator('#voice-confirm').check();await p.locator('#go').click();await p.locator('#exam-submit').click();await p.locator('#exam-finished-screen').waitFor();
 assert.equal(await p.locator('.exam-answer-receipt').count(),0);await p.locator('#exam-view-result').click();
 // Wait for the persisted recording receipt, not merely the synchronous placeholder.
 // The playback button is appended only after the student_state request returns.
 const oralStatus=p.locator('#student-item-feedback .exam-oral-status');
 try{
  await p.locator('.exam-answer-receipt li').waitFor();assert.equal(await p.locator('.exam-answer-receipt li').count(),1);assert.equal(await p.locator('.exam-answer-receipt li[data-result=correct]').count(),1);assert.equal(await p.locator('.exam-answer-reason').innerText(),'解析：小明到學校。');assert.equal(await p.locator('.exam-receipt-stem').innerText(),items[0].stimulus);assert.equal(await p.locator('.exam-receipt-question h3').innerText(),items[0].prompt);assert.equal(await p.locator('.exam-receipt-options p').count(),2);
  assert.deepEqual(commits,[0,1]);assert(clip?.startsWith('data:audio/'));if(process.env.HUAYU_R98_FULL_RECORD){const bytes=Buffer.from(clip.split(',')[1],'base64').length;assert(bytes>75000&&bytes<=345000);console.log('PASS 60-second B1 microphone auto-stop and submitted clip size '+bytes+' bytes');}
  await p.getByRole('button',{name:'回放本次第 2 題的錄音',exact:true}).waitFor();
  assert.equal(await oralStatus.innerText(),'第 2 題：待教師評分');
  graded=true;await p.locator('#check-feedback').click();
  await oralStatus.filter({hasText:'第 2 題：教師評分 0／3｜評語：已評閱'}).waitFor();
  assert.equal(await oralStatus.innerText(),'第 2 題：教師評分 0／3｜評語：已評閱');
  await p.getByRole('button',{name:'回放本次第 2 題的錄音',exact:true}).waitFor();
 }catch(error){
  console.error('Oral receipt diagnostics:',JSON.stringify({cursor,done,graded,commits,hasRecording:!!clip,feedback:await p.locator('#student-item-feedback').allInnerTexts(),receiptCount:await p.locator('.exam-answer-receipt li').count(),errors}));
  throw error;
 }
 assert.deepEqual(commits,[0,1]);assert.equal(done,true);assert.deepEqual(errors,[]);console.log('PASS formal learner fixture: two forward-only items, true microphone API with fake input, objective receipt after submit, speaking pending then published score 0 returned; no external writes.');
}finally{await b.close()}}
(async()=>{await run();await run(true)})().catch(e=>{console.error(e);process.exitCode=1});
