const assert=require('node:assert/strict'), fs=require('node:fs'), {chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8'),app='https://projection.invalid/huayu-tongtongtong/launch.html';
const course={id:'11111111-1111-4111-8111-000000000001',title:'合成教材',created:'2026-01-01T10:00:00Z'};
const row={id:'22222222-2222-4222-8222-000000000001',class_label:'甲班',expires:'2099-01-01',created:'2026-01-01',open_slide:null,open_question:null};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.HUAYU_CHROME||undefined,args:['--no-sandbox']});
 try{
 for(const width of [390,820,1280]){
 const p=await b.newPage({viewport:{width,height:860}}),errors=[],calls=[];let shared=false,sent=6;
 row.open_slide=row.open_question=null;
 p.setDefaultTimeout(3000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.route('**/*',r=>r.abort());
 await p.route(app,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
 await p.route('https://*.supabase.co/**',r=>{
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  const path=new URL(r.request().url()).pathname,a=r.request().postDataJSON()||{},op=path.split('huayu_launch_').pop();
  let json;
  if(path.startsWith('/auth/'))json={access_token:'isolated'};
  else if(op==='dashboard')json={allowed:true,units:[course],learners:[],links:[]};
  else if(op==='history')json={classes:[{id:'class1',label:'甲班'}],work:[]};
  else if(op==='class_links')json={links:[]};
  else if(op==='snapshot_list')json=[];
  else if(op==='item_review')json={ok:true,work:[]};
  else if(op==='material_library'||op==='course_assignments')json={items:[]};
  else if(op==='reload')json={...course,source:'合成教材',sourceChecked:true,level:'A2',method:'溝通型',tbcl:'3',goals:['能回答'],slides:[{title:'教室',questions:[{prompt:'你看到了什麼？'},{prompt:'你要去哪裡？',liveChoices:['臺北','臺中','臺南','高雄']}]},{title:'第二頁',questions:[]}],study:[],exam:[]};
  else if(op==='classroom_question'){
   calls.push([a.p_action,a.p_slide,a.p_question]);const act=a.p_action;
   if(act==='issue'){shared=true;json={id:row.id,token:'a'.repeat(64)};}
   else if(act==='list')json={ok:true,shares:shared?[row]:[]};
   else if(act==='open_question'){row.open_slide=a.p_slide;row.open_question=a.p_question;json={ok:true};}
   else if(act==='close_question'){row.open_slide=row.open_question=null;json={ok:true};}
   else if(act==='state')json={ok:true,current:{slide:0,question:1,prompt:'你要去哪裡？',choices:['臺北','臺中','臺南','高雄']}};
   else if(act==='answer'){calls.push(['answer_value',a.p_answer]);json={ok:true};}
   else if(act==='projection_counts'){ const open=row.open_slide===a.p_slide; json={ok:true,sent:open?sent:12,eligible:12,choice_mode:true,open,choices:open?null:[{label:'臺北',count:3},{label:'臺中',count:3},{label:'臺南',count:3},{label:'高雄',count:3}]}; }
  }
  return r.fulfill({headers,status:json?200:404,json:json||{}});
 });
 const $=s=>p.locator(s),text=t=>p.getByText(t,{exact:true});
 await p.goto(app);await $('#who').fill('teacher@example.test');await $('#pass').fill('fixture');await $('#form button').click();
 await $('#prep-library').click();await $('article').getByText('開啟課程',{exact:true}).click();await $('#deck').waitFor();
 await $('#open-class-question').click();await $('#classroom-question-controls select').first().selectOption('class1');await text('建立班級 QR Code').click();
 await $('#classroom-question-controls').getByText('分享中',{exact:false}).first().waitFor();
 await $('#start-classroom').click();
 const before=await p.evaluate(()=>scrollY);await p.mouse.move(30,780);await p.mouse.wheel(0,320);
 assert.equal(await p.evaluate(()=>scrollY),before);
 const live=$('.classroom-projection-live'),pin=$('.classroom-pinned-results');
 await live.locator('summary').first().click();
 const open=live.getByText('開放本頁所選題目',{exact:true});await open.waitFor();
 assert(!await pin.isVisible());assert(!calls.some(c=>c[0]==='open_question'));
 await live.getByLabel('本頁提問',{exact:true}).selectOption('1');await open.click();
 await live.getByText('回答本頁已開放提問 QR Code',{exact:true}).waitFor();
 assert(calls.some(x=>x[0]==='open_question'&&x[1]===0&&x[2]===1));
 await pin.getByText('本頁第 2 題：6／12 人已回答。 停止作答後才顯示選項比例。',{exact:true}).waitFor();
 assert(await live.getAttribute('open')!==null);await pin.getByText('隱藏統計',{exact:true}).click();assert(!await pin.isVisible());
 await live.getByText('把統計顯示在本頁',{exact:true}).click();await pin.getByText('本頁第 2 題：6／12 人已回答。 停止作答後才顯示選項比例。',{exact:true}).waitFor();
 assert(!await live.getAttribute('open'));
 assert(!await $('#classroom-presenter').getByText('PRIVATE INDIVIDUAL RESPONSE',{exact:false}).count());
 assert(await $('#classroom-presenter').evaluate(x=>x.scrollWidth<=x.clientWidth+1));
 sent=2;await pin.getByText('小樣本不顯示人數。 停止作答後才顯示選項比例。',{exact:true}).waitFor({timeout:6800});assert(!await pin.locator('meter').isVisible());
 await $('[data-class-next]').click();assert(!await pin.isVisible());await live.locator('summary').first().click();await live.getByText('本頁沒有可開放的提問。').waitFor();
 assert.equal(calls.filter(x=>x[0]==='open_question').length,1);
 await $('[data-class-prev]').click();await live.getByText('停止本頁作答',{exact:true}).click();await pin.getByText('A・臺北　25%',{exact:true}).waitFor();await pin.getByText('B・臺中　25%',{exact:true}).waitFor();assert.equal(await pin.locator('.classroom-choice-bars meter').count(),4);
 assert.equal(calls.filter(x=>x[0]==='close_question').length,1);
 await p.goto(app+'#question='+'a'.repeat(64));await $('#who').fill('h111111111111111');await $('#pass').fill('test-only');await $('#form button').click();
 await $('#live-answer-form select').selectOption('choice:2');await $('#live-answer-form button').click();
 await $('#live-answer-form').getByText('已送出。',{exact:true}).waitFor();
 assert(calls.some(v=>v[0]==='answer_value'&&v[1]==='choice:2'));
 assert.deepEqual(errors,[]);console.log('PASS',width,'teacher login → class share → specific slide + question, optional anonymous projection, small-sample, stop and page navigation');await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
