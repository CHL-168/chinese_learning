const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const site='https://assessment-result-history.test/launch.html',html=fs.readFileSync(__dirname+'/../launch.html','utf8');
const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1050,height:800}}),errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
 page.on('dialog',d=>d.accept());
 await page.route('**/*',async r=>{
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,site))return;
  const u=new URL(r.request().url());if(u.origin===new URL(site).origin&&u.pathname==='/launch.html')return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  const a=r.request().postDataJSON()||{},op=u.pathname.split('/').pop();let json={ok:true};
  if(op.endsWith('_item_review')){
   if(a.p_action==='teacher_summary')json={ok:true,work:[{id:'exam1',clip_count:2,pending_count:2,published_count:0},{id:'study1',clip_count:0,pending_count:1,published_count:0,study_total:1,answered_count:1}]};
   else if(a.p_action==='teacher_items')json={ok:true,items:a.p_work==='exam1'?[{index:0,type:'reading',prompt:'不需要回饋的閱讀題',has_clip:false},{index:1,type:'listening',prompt:'不需要回饋的聽力題',has_clip:false},{index:2,type:'speaking',prompt:'第一題口語',has_clip:true},{index:3,type:'speaking',prompt:'第二題口語',has_clip:true}]:[{index:0,type:'study',prompt:'自學保留',written_response:'自學內容',has_clip:false}]};
   else if(a.p_action==='teacher_publish'||a.p_action==='teacher_draft'){writes.push(a);json={ok:true,published:a.p_action==='teacher_publish'};}
  }else if(op.endsWith('_publish_feedback_batch')){writes.push(a);json={ok:true,published:a.p_items.length};}
  return r.fulfill({headers,json});
 });
 await page.goto(site);
 await page.evaluate(()=>{jwt='fixture';const root=document.createElement('div');root.id='history-fixture';document.querySelector('#app').replaceChildren(root);
  const base={learner_id:'student',label:'模擬學生',class_id:'class',done:true,attempt_no:1};
  learningHistory(root,{classes:[{id:'class',label:'測試班級'}],learners:[{id:'student',class_id:'class'}],links:[],units:[],work:[{...base,id:'exam1',kind:'exam',title:'評量',score:2,total:2,has_voice:true},{...base,id:'study1',kind:'study',title:'自學',has_voice:false}]},{title:v=>v,okAudio:()=>true,review:async()=>({})});
 });
 const root=page.locator('#history-fixture');
 const exam=root.locator('.records > details').filter({hasText:'學習評量'});await exam.locator('summary').first().click();await exam.getByRole('button',{name:'開啟口語評分'}).click();
 await exam.getByRole('heading',{name:'口語評分（評語選填）'}).waitFor();
 assert.equal(await exam.locator('textarea').count(),2);assert.equal(await exam.getByText('不需要回饋的閱讀題').count(),0);assert.equal(await exam.getByText('不需要回饋的聽力題').count(),0);
 const oral=exam.locator('details').filter({hasText:'第一題口語'}).last();await oral.locator('summary').first().click();
 await oral.getByRole('button',{name:'發佈口語分數'}).click();await oral.getByText('請先選擇口語分數。').waitFor();assert.equal(writes.length,0);
 await oral.getByLabel('口語教師評分（課堂用，0–3；必填）').selectOption('0');await oral.getByRole('button',{name:'發佈口語分數'}).click();
 await oral.getByText('已發佈口語分數，學生現在可以查看。').waitFor();assert.equal(writes.at(-1).p_feedback,'');assert.equal(writes.at(-1).p_score,0);
 const oral2=exam.locator('details').filter({hasText:'第二題口語'}).last();await oral2.locator('summary').first().click();
 await oral2.getByLabel('口語教師評分（課堂用，0–3；必填）').selectOption('3');await oral2.getByRole('button',{name:'儲存評分草稿'}).click();
 await exam.getByRole('button',{name:'發佈此份作答的已存口語分數（1 則）'}).click();assert.deepEqual(writes.at(-1).p_items,[{idx:3,feedback:'',score:3}]);
 const study=root.locator('.records > details').filter({hasText:'學生自學'});await study.locator('summary').first().click();await study.getByRole('button',{name:'開啟逐題回饋'}).click();
 await study.getByText('逐題自學回饋（不計分）').waitFor();await study.getByText('第 1 題｜自學保留｜尚未回饋').click();await study.getByRole('button',{name:'發佈此題給學生'}).click();await study.getByText('請先填寫回饋。').waitFor();
 await study.getByRole('textbox').fill('保留形成性回饋');await study.getByRole('button',{name:'發佈此題給學生'}).click();await study.getByText('已發佈此題回饋，學生現在可以查看。').waitFor();assert.equal(writes.at(-1).p_feedback,'保留形成性回饋');assert.equal(writes.at(-1).p_score,null);
 assert.deepEqual(errors,[]);console.log('PASS: teacher history excludes reading/listening feedback, oral score zero and batch score-only, optional comment, study formative feedback remains required.');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
