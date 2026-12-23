// Synthetic fixture for the current anonymous per-slide poll protocol.
// Every request is intercepted; no accounts, votes or releases on the live service.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
exports.run=async function({guest=false}={}){
 const html=fs.readFileSync(path.join(__dirname,'../../launch.html'),'utf8'),app='https://projection.invalid/huayu-tongtongtong/launch.html';
 const course={id:'11111111-1111-4111-8111-000000000001',title:'合成教材',created:'2026-01-01T10:00:00Z'},poll='22222222-2222-4222-8222-000000000001',token='a'.repeat(64);
 const labels=['臺北','臺中','臺南','高雄'],counts=[2,1,1,2];
 const b=await chromium.launch({executablePath:process.env.HUAYU_CHROME||process.env.HUAYU_TEST_CHROMIUM||undefined,args:['--no-sandbox']});
 try{for(const width of guest?[390]:[390,820,1280]){
  const p=await b.newPage({viewport:{width,height:860}}),errors=[],calls=[],votes=[];let opened=false,sent=6;
  p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.route('**/*',r=>r.abort());await p.route(app,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await p.route('https://*.supabase.co/**',r=>{
   const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
   if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
   const u=new URL(r.request().url()).pathname,a=r.request().postDataJSON()||{},op=u.split('huayu_launch_').pop();let json;
   if(u.startsWith('/auth/'))json={access_token:'isolated'};
   else if(op==='dashboard')json={allowed:true,units:[course],learners:[],links:[]};
   else if(op==='history')json={classes:[{id:'class1',label:'甲班'}],work:[]};
   else if(op==='class_links')json={links:[]};
   else if(op==='snapshot_list')json=[];
   else if(op==='item_review')json={ok:true,work:[]};
   else if(op==='material_library'||op==='course_assignments')json={items:[]};
   else if(op==='reload')json={...course,source:'合成教材：你想去臺北還是臺南？',sourceChecked:true,level:'A2',method:'溝通型',tbcl:'3',goals:['能回答選擇'],slides:[{title:'你想去哪裡？',questions:[{prompt:'你看到了什麼？'},{prompt:'你想去哪裡？',liveChoices:labels}]},{title:'第二頁',questions:[]}],study:[],exam:[]};
   else if(op==='anonymous_poll_teacher'){
    calls.push(a);const report={ok:true,open:opened,sent,choices:sent>=5?labels.map((label,i)=>({label,count:counts[i]})):[],private:'PRIVATE INDIVIDUAL RESPONSE'};
    if(a.p_action==='open'){opened=true;json={ok:true,id:poll,token};}
    if(a.p_action==='counts')json=report;
    if(a.p_action==='close'){opened=false;json={...report,open:false};}
   }
   else if(op==='anonymous_poll_guest'){
    if(a.p_action==='read')json={ok:true,open:opened,prompt:'你想去哪裡？',choices:labels};
    if(a.p_action==='vote'){votes.push(a);json={ok:true,open:opened};}
   }
   return r.fulfill({headers,status:json?200:404,json:json||{}});
  });
  const $=s=>p.locator(s);
  await p.goto(app);await $('#who').fill('teacher@example.test');await $('#pass').fill('fixture');await $('#form button').click();
  await $('#prep-library').click();await $('article').getByText('開啟課程',{exact:true}).click();await $('#deck').waitFor();
  await $('#start-classroom').click();const live=$('.classroom-projection-live'),pin=$('.classroom-pinned-results');
  await live.locator('summary').first().click();
  const open=live.getByRole('button',{name:'開放匿名作答'});await open.waitFor();
  assert(!await pin.isVisible());assert.equal(calls.length,0);
  await live.locator('select').nth(1).selectOption('1');
  await open.click();await live.getByText('匿名作答 QR Code',{exact:true}).waitFor();
  assert.equal(calls[0].p_action,'open');assert.equal(calls[0].p_slide,0);assert.equal(calls[0].p_question,1);
  assert.equal(await live.locator('a').getAttribute('href'),app+'#poll='+token);
  await pin.getByText('A・臺北　33%',{exact:true}).waitFor();
  assert(!await $('#classroom-presenter').getByText('PRIVATE INDIVIDUAL RESPONSE',{exact:false}).count());
  assert(await $('#classroom-presenter').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  if(guest){
   await p.goto('about:blank');await p.goto(app+'#poll='+token);const panel=$('#anonymous-poll-guest');
   await panel.getByText('你想去哪裡？',{exact:true}).waitFor();
   assert.equal(await $('#form').count(),0,'anonymous guest must not log in');
   await panel.locator('input[value="2"]').check();await panel.getByRole('button',{name:'送出答案'}).click();
   await panel.getByText(/仍只算一票/).waitFor();assert.equal(votes[0].p_choice,2);assert.match(votes[0].p_voter,/^[0-9a-f]{64}$/);
   assert.deepEqual(Object.keys(votes[0]).sort(),['p_action','p_choice','p_token','p_voter']);
   await panel.locator('input[value="3"]').check();await panel.getByRole('button',{name:'送出答案'}).click();await p.waitForFunction(()=>document.querySelector('#anonymous-poll-guest button')?.disabled===false);
   assert.equal(votes[1].p_voter,votes[0].p_voter);assert.equal(votes[1].p_choice,3);
  }else{
   sent=2;await pin.getByText(/至少 5 份回答/).waitFor({timeout:8000});assert.equal(await pin.locator('meter').count(),0);
   await $('[data-class-next]').click();assert(!await pin.isVisible());
   if(!(await live.getAttribute('open')!==null))await live.locator('summary').first().click();
   await live.getByText(/本頁未設定即時選擇題/).waitFor();
   await $('[data-class-prev]').click();if(await live.getAttribute('open')===null)await live.locator('summary').first().click();
   await live.getByRole('button',{name:'停止本題作答'}).click();await pin.getByText(/作答已結束/).waitFor();
   assert.equal(calls.filter(x=>x.p_action==='open').length,1);assert.equal(calls.filter(x=>x.p_action==='close').length,1);
  }
  assert.deepEqual(errors,[]);console.log('PASS',width,guest?'anonymous guest, no identity, update same vote':'teacher-selected poll, live ratio, threshold, page-specific close and no private response');await p.close();
 }}finally{await b.close();}
};
