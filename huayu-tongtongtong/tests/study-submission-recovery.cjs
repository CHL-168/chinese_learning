const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../launch.html'),'utf8');
const base='https://fixture.test/launch.html',token='a'.repeat(64),id='00000000-0000-4000-8000-000000000001';
const jwt='eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({sub:id})).toString('base64url')+'.synthetic';
const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const question=i=>'認識臺灣測試題 '+(i+1);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const p=await b.newPage();p.setDefaultTimeout(5000);
  const posted=new Map(),sequence=[],errors=[];let step=1,done=false,failOnce=false,lostReceipt=false;
  let draft={ok:true,work_id:id,rev:0,cursor:0,answers:{},done:false};
  p.on('pageerror',err=>errors.push(err.message));
  await p.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url()), op=url.pathname.split('/').pop();
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(route,base))return;
   if(url.hostname==='fixture.test')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
   if(!url.hostname.endsWith('.supabase.co'))return route.abort();
   if(req.method()==='OPTIONS')return route.fulfill({headers,status:204});
   const f=req.postDataJSON()||{}; let j={ok:true,items:[]};
   const row=()=>({id,number:1,step,done});
   if(op==='token')j={access_token:jwt,user:{id}};
   else if(op==='huayu_launch_open')j={kind:'study',title:'認識臺灣',level:'B2',reader:{lines:[{sp:'',zh:'我們搭火車環島。'}],grammar:[],vocab:[]},items:[{prompt:question(0),example:'搭捷運。'},{prompt:question(1),example:'我想坐火車。'}]};
   else if(op==='huayu_launch_attempts')j=f.p_action==='result'?{ok:true,work_id:id,step,done,attempt_no:1}:{ok:true,current:row(),attempts:[row()],maximum:10};
   else if(op==='huayu_launch_study_resume'){
    if(f.p_action==='save'){
     assert.equal(f.p_rev,draft.rev);
     draft={ok:true,work_id:id,rev:draft.rev+1,cursor:f.p_cursor,answers:f.p_answers,done};
    }
    j={...draft,done};
   }else if(op==='huayu_launch_attempt_progress'){
    if(f.p_done)assert.equal(posted.size,2,'cannot seal a partially submitted study attempt');
    step=Math.max(step,f.p_step); done=done||f.p_done;sequence.push(['step',f.p_step,f.p_done]);j={ok:true,work_id:id,step,done,attempt_no:1};
   }else if(op==='huayu_launch_item_review'){
    assert.equal(f.p_work,id);
    if(f.p_action==='student_state')j={ok:true,work_id:id,items:[...posted].map(([index,written_response])=>({index,written_response}))};
    if(f.p_action==='save_text'){
     sequence.push(['send',f.p_index]);
     // This is the live SQL condition, independent of the private draft cursor.
     if(f.p_index>=step||failOnce){failOnce=false;return route.fulfill({headers,status:400,json:{code:'22023',message:'Unknown study item'}});}
     assert(!done);
     posted.set(f.p_index,f.p_feedback);
     if(lostReceipt){lostReceipt=false;return route.abort();}
     j={ok:true,saved:true,index:f.p_index};
    }
   }else if(op==='huayu_launch_study_media')j={ok:true,configured:true};
   return route.fulfill({headers,json:j});
  });
  await p.goto(base+'#a='+token);
  await p.locator('#who').fill('h000000000000001');await p.locator('#pass').fill('fixture');
  await p.getByRole('button',{name:'登入',exact:true}).click();
  await p.locator('[data-study-mode=practice]').click();
  await p.locator('[data-journey-legacy-practice]').click();
  const heading=(name)=>p.getByRole('heading',{name,exact:true}).first();
  const exact=name=>p.getByRole('button',{name,exact:true}).first();
  const text=async value=>{
   if(!await p.locator('#study-written').isVisible())await exact('打字作答').click();
   await p.locator('#study-written').fill(value);
  };
  await heading(question(0)).waitFor();await text('我搭捷運。');await exact('確認送出文字').click();
  await p.locator('#study-written-status').getByText('已把本題文字交給老師，不作為口說成績。').waitFor();
  await p.locator('#go').click();await heading(question(1)).waitFor();
  assert.equal(step,1);assert.equal(draft.cursor,1);
  await text('我想坐火車。');failOnce=true;
  await exact('確認送出文字').click();
  await p.locator('#study-written-status').getByText(/尚未送出給老師/).waitFor();
  assert.equal(await p.locator('#study-written').inputValue(),'我想坐火車。');
  await p.locator('#go').click();await exact('不送出，查看本次練習').click();
  await heading('完成部分練習').waitFor();
  await p.getByText('老師已收到 1／2 題。', {exact:false}).first().waitFor();
  await p.getByText('我的私人文字草稿：我想坐火車。',{exact:true}).waitFor();
  assert.equal(done,false);
  await exact('更新本次回饋').click();await heading('完成部分練習').waitFor();
  await exact('接續本次練習').click();await heading(question(1)).waitFor();
  assert.equal(await p.locator('#study-written').inputValue(),'我想坐火車。');
  lostReceipt=true;await exact('確認送出文字').click();
  await p.locator('#study-written-status').getByText(/已把本題文字交給老師/).waitFor();
  assert.equal(posted.get(1),'我想坐火車。');
  await p.locator('#go').click();await heading('自學完成').waitFor();
  await p.getByText('老師已收到 2／2 題。',{exact:false}).first().waitFor();
  assert.equal(done,true);
  assert.deepEqual(sequence,[['step',1,false],['send',0],['step',2,false],['send',1],['step',2,false],['step',2,false],['send',1],['step',2,true]]);
  assert.deepEqual(errors,[]);
  const labels=await p.evaluate(()=>['done','partial','ongoing','unverified','unanswered'].map((_,i)=>historyCompletion([{kind:'study',done:true},{kind:'study',done:true},{kind:'study',done:false},{kind:'study',done:true},{kind:'study',done:true}][i],[{answered_count:2,study_total:2},{answered_count:1,study_total:2},{answered_count:0,study_total:2},null,{answered_count:0,study_total:2}][i])));
  assert.deepEqual(labels,['done','partial','ongoing','unverified','unanswered']);
  console.log('PASS: question two checks live SQL step, private response survives failure, partial remains resumable, lost receipt recovered by readback, only actual two-item submission completes, legacy partial history not mislabeled');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
