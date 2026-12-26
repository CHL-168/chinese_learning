const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const site='https://whole-paper-fixture.test/launch.html',html=fs.readFileSync(__dirname+'/../launch.html','utf8');
const invite='a'.repeat(64),work='10000000-0000-4000-8000-000000000001',uid='10000000-0000-4000-8000-000000000002';
const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
async function run(cached=false){const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000);
 let cursor=0,done=false,groupCalls=0,singleCalls=0,deadline=null,forwardCalls=0;
 const opts=['甲','乙','丙','丁','戊','己'],items=Array.from({length:20},(_,i)=>({type:'reading',prompt:'閱讀題 '+(i+1),stimulus:'教材情境',options:i<3?opts:['甲','乙']}));
 const timing=()=>({deadlineAt:new Date(deadline).toISOString(),serverNow:new Date().toISOString()});
 const state=()=>({...timing(),ok:true,work_id:work,next_index:cursor,total:20,ready:cursor===20,done,score:cursor,notes:[],...(done?{timedEnd:'expired'}:{})});
 await page.route('**/*',async r=>{
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,site))return;
  const u=new URL(r.request().url());if(u.origin===new URL(site).origin&&u.pathname==='/launch.html')return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  const a=r.request().postDataJSON()||{},op=u.pathname.split('/').pop();let json={ok:true};
  if(op==='token')json={access_token:'fixture',user:{id:uid}};
  if(op.endsWith('_open'))json={kind:'exam',examPaper:'half',examTimeMinutes:5,title:'整卷模擬驗收',items:items.map(x=>({type:x.type}))};
  if(op.endsWith('_attempts'))json={ok:true,current:{id:work,number:1,done},attempts:[],...state()};
  if(op.endsWith('_item_review'))json={ok:true,work_id:work,items:[]};
  if(op.endsWith('_exam_play')){if(a.p_action==='review'){assert.equal(done,true);json={ok:true,items};}else{assert.equal(a.p_index,cursor);json={ok:true,used:0,limit:0,...timing(),startedAt:new Date().toISOString(),question:items[cursor]};}}
  if(op.endsWith('_exam_group')){
   assert.equal(a.p_index,cursor);
   if(a.p_action==='preview')json=cursor===0?{available:true,first:0,last:2,rows:items.slice(0,3).map((x,n)=>({n,prompt:x.prompt})),stimulus:'共同文章',options:opts,unique:true}:{available:false};
   else{assert.deepEqual(a.p_choices,[5,1,2]);groupCalls++;cursor=3;json=state();}
  }
  if(op.endsWith('_exam_forward')){forwardCalls++;if(deadline===null)deadline=Date.now()+5000;if(Date.now()>=deadline)done=true;
   if(a.p_action==='commit'){assert.equal(a.p_index,cursor);assert.equal(a.p_choice,1);assert.ok(cursor>=3);cursor++;singleCalls++;}
   if(a.p_action==='submit'){assert.equal(cursor,20);done=true;}
   json=state();
  }
  if(op.endsWith('_activity_media_asset'))json={ok:true,media:{},assets:[]};
  return r.fulfill({headers,json});
 });
 await page.goto(site+'#a='+invite);await page.locator('#who').fill('h000000000000001');await page.locator('#pass').fill('fixture-pass');await page.getByRole('button',{name:'登入',exact:true}).click();await page.locator('#begin').click();
 assert.equal(await page.evaluate(()=>typeof assessmentCue==='function'),true,'cue helper must be visible from learner scope');
 await page.locator('.exam-group-choices').waitFor();assert.equal(await page.locator('.exam-group-question').count(),3);assert.equal(await page.locator('.exam-group-option-text').count(),18);
 assert.equal(await page.locator('#back').count(),0);assert.equal(await page.getByText('共同文章',{exact:true}).count(),1);
 await page.getByText(/課堂評量剩餘時間/).waitFor();
 await page.locator('[name=learner-matrix-0][value="5"]').check();await page.locator('[name=learner-matrix-1][value="1"]').check();await page.locator('[name=learner-matrix-2][value="2"]').check();await page.locator('#learner-matrix-next').click();
 await page.getByRole('heading',{name:items[3].prompt,exact:true}).waitFor();
 if(cached){
  await page.waitForFunction(()=>!document.querySelector('#go').disabled);const before=forwardCalls,originalDeadline=deadline;
  await page.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))});
  await page.locator('#exam-page-return').waitFor();await page.waitForTimeout(5500);
  assert.equal(forwardCalls,before);assert.equal(deadline,originalDeadline);assert.equal(cursor,3);assert.equal(groupCalls,1);assert.equal(singleCalls,0);assert.equal(done,false);
  assert(await page.getByRole('button',{name:'重新開啟評量',exact:true}).isEnabled());assert(await page.locator('#go').isDisabled());assert.deepEqual(errors,[]);
  console.log('PASS timed cached return: no deadline restart, state/commit/submit request or local expiry replay; server deadline untouched; explicit re-entry required.');return;
 }
 await page.getByRole('heading',{name:'結束考試，請查看評量結果',exact:true}).waitFor({timeout:10000});await page.locator('#exam-view-result').click();await page.getByRole('heading',{name:'已交卷',exact:true}).waitFor();
 await page.getByText('時間已到，已確認作答自動交卷。',{exact:true}).waitFor();
 assert.equal(groupCalls,1);assert.equal(singleCalls,0);assert.equal(done,true);assert.deepEqual(errors,[]);
 console.log('PASS timed browser: server-clock countdown, atomic group, automatic expiry state receipt, no extra commits.');
 }finally{await browser.close()}}
(async()=>{await run();await run(true)})().catch(e=>{console.error(e);process.exitCode=1});
