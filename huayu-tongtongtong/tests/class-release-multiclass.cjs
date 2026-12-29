const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'launch.html'),'utf8'),origin='https://r94-class-release.test',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const id=n=>'f1000000-0000-4000-8000-'+String(n).padStart(12,'0'),teacher=id(1),course=id(2),a=id(3),b=id(4),c=id(5),student=id(6),code='h000000000000001';
const classes=[{id:a,label:'甲班'},{id:b,label:'乙班'},{id:c,label:'丙班'}],source='【詞彙】\n今天、明天、圖書館、一起去。這些是要練習的詞彙。\n\n---\n\n【篇章】\n星期六早上，我和朋友一起去圖書館讀書。下午我們討論週末的計畫，明天再去公園。';
const initial={title:'週末計畫',source,sourceChecked:true,goals:['能說週末安排'],goal:'1. 能說週末安排',method:'構式型',level:'A2',tbcl:'3',minutes:50,
 slides:[],study:[{prompt:'你週末要去哪裡？',stimulus:'一起安排週末。',hint:'用想要搭配地點。',example:'我想去圖書館。',options:[],media:{enabled:false}}],exam:[{type:'reading',prompt:'他去哪裡？',stimulus:'他去圖書館。',options:['圖書館','學校'],answer:0,reason:'他去圖書館。'}],examPaper:'lesson'};
async function scenario(browser,viewport){
 const p=await browser.newPage({viewport}),errors=[],calls={snapshot:[],publish:[],invites:[],seat:[],unsupported:[]},saved=new Map(),links=[],rosterMissing=new Set([c]),linkMissing=new Set([b]);let failB=true,denySeat=true;
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(10000);
 await p.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url()),op=u.pathname.split('/').pop().replace(/^huayu_launch_/,'');
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,origin))return;
   if(u.origin===origin){const file=path.join(root,decodeURIComponent(u.pathname));if(u.pathname==='/launch.html'||u.pathname==='/')return r.fulfill({body:html,contentType:'text/html;charset=utf-8'});if(fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file});return r.fulfill({status:404});}
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
   const q=req.postDataJSON()||{};let json={ok:true};
   if(op==='token')json={access_token:'fixture',user:{id:teacher}};
   else if(op==='dashboard')json={allowed:true,units:[{id:course,title:initial.title},...[...saved.values()].map(v=>({id:v.id,title:v.data.title,level:v.data.level}))],learners:[{id:student,code,label:'甲班座號 1',class_id:a}],links,work:[]};
   else if(op==='history')json={classes,assignments:[],work:[]};
   else if(op==='snapshot_list')json=[...saved.values()].map(v=>({id:v.id,kind:v.kind}));
   else if(op==='library_archive')json={ids:[],items:[]};
   else if(op==='class_links')json={links};
   else if(op==='reload')json=q.p_unit===course?structuredClone(initial):structuredClone([...saved.values()].find(x=>x.id===q.p_unit)?.data||{});
   else if(op==='fixed_roster')json={rows:[],unmapped:[]};
   else if(op==='seat_roster_by_class')json={rows:q.p_class===a?[{code,seat:'1'}]:[]};
   else if(op==='issue_seat'){calls.seat.push(q);json=denySeat?{ok:false,error:'座號已配對其他學習者，請核對名冊。'}:{ok:true,id:id(99),seat:'1',token:'e'.repeat(64)};}
   else if(op==='snapshot'){
    calls.snapshot.push(structuredClone(q));
    assert.ok(['study','exam'].includes(q.p_kind));assert.equal(q.p_data.sourceChecked,true);assert.deepEqual(q.p_data.goals,initial.goals);assert.equal(q.p_data.source,source);
    assert.equal(q.p_data.slides.length,0);assert.equal(q.p_data[q.p_kind==='study'?'exam':'study'].length,0);
    if(!saved.has(q.p_request))saved.set(q.p_request,{id:id(20+saved.size),kind:q.p_kind,data:structuredClone(q.p_data)});
    const v=saved.get(q.p_request);assert.deepEqual(v.data,q.p_data);json={id:v.id,kind:v.kind};
   }else if(op==='publish_class'){
    calls.publish.push(structuredClone(q));
    assert.ok([...saved.values()].some(v=>v.id===q.p_unit&&v.kind===q.p_kind),'only frozen IDs');
    if(rosterMissing.has(q.p_class))json={rosterRequired:true};
    else{
     let prior=links.find(x=>x.class_id===q.p_class&&x.unit_id===q.p_unit&&x.kind===q.p_kind&&!x.closed);
     if(prior)json={id:prior.id,token:prior.token,existing:true};
     else{
      prior={id:id(40+links.length),class_id:q.p_class,unit_id:q.p_unit,kind:q.p_kind,closed:false,shareable:true,token:(links.length+1).toString(16).repeat(64)};links.push(prior);
      json={id:prior.id,token:prior.token,existing:false};
      // Server committed before transport response was lost. Retry must read
      // active class links, not issue a second RPC or create another version.
      if(q.p_class===b&&failB){failB=false;return r.fulfill({status:503,headers,json:{message:'fixture lost response'}})}
     }
    }
   }else if(op==='class_invite'){const v=links.find(x=>x.id===q.p_link);json={available:!!v,token:v?.token};}
   else if(op==='class_seat_manage'){
    if(q.p_action==='issue'){calls.invites.push(q.p_class);if(linkMissing.has(q.p_class))return r.fulfill({status:409,headers,json:{message:'班級共用座號入口尚未啟用。'}});
     json={ok:true,token:(q.p_class===a?'a':q.p_class===b?'b':'c').repeat(64)};}
    else json={ok:true,classes:[],roster:[],rows:[],enabled:true};
   }else if(op==='close'){const row=links.find(x=>x.id===q.p_link);if(row)row.closed=true;json={ok:true};}
   else if(['save','publish','study_draft','course_register_material'].includes(op)||op.startsWith('huayu-'))calls.unsupported.push([op,q]);
   return r.fulfill({headers,json});
 });
 await p.goto(origin+'/launch.html#courses');await p.locator('#who').fill('teacher@example.test');await p.locator('#pass').fill('fixture-password');await p.locator('#form button').click();await p.locator('#prep-steps').waitFor({state:'attached'});
 // Independent work outcome tracking must not depend on focused button.
 await p.evaluate(async()=>{document.activeElement.blur();workClick=null;await work('正在測試…',async()=>{throw Error('名冊不符。')})});
 assert.equal(await p.locator('#note').textContent(),'未完成：名冊不符。');
 await p.evaluate(async()=>{document.activeElement.blur();workClick=null;await work('正在測試…',async()=>{status('已核對結果。','success')})});
 assert.equal(await p.locator('#note').textContent(),'已核對結果。');
 await p.evaluate(async()=>{document.activeElement.blur();workClick=null;await work('正在測試…',async()=>{})});
 assert.equal(await p.locator('#note').textContent(),'');
 // In a standalone release-flow checkout the seat-agent helper is not yet merged.
 // Mock that interface only if absent; the integrated checkout uses actual helper.
 await p.evaluate(()=>{if(typeof classSeatInvite!=='function')window.classSeatInvite=async(classId)=>{const x=await api('class_seat_manage',{p_action:'issue',p_class:classId});return new URL(location.pathname+'#class-seat='+x.token,location.origin).href;};});
 await p.getByRole('button',{name:'開啟課程',exact:true}).first().click();
 {const navToggle=p.locator('#staff-navigation-toggle');if(await navToggle.isVisible()&&await navToggle.getAttribute('aria-expanded')==='false')await navToggle.click();await p.getByRole('link',{name:/學生自學/}).click();}
 assert.equal(await p.evaluate(()=>planOK&&sourceReview.checked.every(Boolean)),true);
 await p.locator('#publish-class').selectOption(a);
 // Exact historic no-focus rejected seat issue, while preserving true result.
 if(await p.locator('#seat-reissue-btn').count()){
  // The native details toggle is queued asynchronously; wait for the actual
  // toggle-triggered roster reload before filling fields, otherwise it may clear
  // the seat after the test has filled it (particularly in mobile Chromium).
  await p.locator('#seat-issuer summary').first().evaluate(el=>{const details=el.closest('details');window.fixtureSeatToggle=new Promise(resolve=>details.addEventListener('toggle',resolve,{once:true}));});
  await p.locator('#seat-issuer summary').first().click();
  await p.evaluate(()=>window.fixtureSeatToggle);
  await p.waitForFunction(()=>!$('seat-issue-student').disabled&&Array.from($('seat-issue-student').options).some(o=>o.value==='h000000000000001'));
  await p.locator('#units').selectOption(course);
  await p.locator('#seat-issue-student').selectOption(code);
  await p.locator('#seat-issue-input').fill('1');
  await p.evaluate(()=>{document.activeElement.blur();workClick=null;$('seat-reissue-btn').onclick()});
  await p.waitForFunction(()=>!busy&&$('note').textContent.includes('座號已配對'));
  assert.match(await p.locator('#note').textContent(),/未完成：座號已配對/);
  assert.equal(await p.locator('#seat-issued-result a').count(),0);
 }
 const open=p.locator('#independent-release-study'),dlg=p.locator('#independent-release-dialog');
 await open.click();await dlg.waitFor();
 assert.equal(await dlg.locator('.release-class-picker input').count(),3);
 assert.equal(await dlg.locator('.release-class-picker').isVisible(),false);
 assert.equal(calls.publish.length,0);
 await dlg.getByRole('button',{name:'核准內容',exact:true}).click();
 await dlg.getByText(/已獨立儲存核准自學/).first().waitFor();
 assert.equal(calls.snapshot.length,1);assert.equal(calls.publish.length,0);
 await dlg.locator('.release-class-picker input[value="'+b+'"]').check();await dlg.locator('.release-class-picker input[value="'+c+'"]').check();
 await dlg.getByRole('button',{name:'發放給學生',exact:true}).click();
 await dlg.getByText(/已確認 1／3 班的活動開放/).first().waitFor();
 assert.equal(calls.snapshot.length,1);assert.equal(calls.publish.length,3);assert.equal(links.length,2);
 assert.equal(await dlg.locator('[data-release-status=ready]').count(),1);
 assert.equal(await dlg.locator('[data-release-status=failed]').count(),1);
 assert.equal(await dlg.locator('[data-release-status=roster]').count(),1);
 assert.equal(await dlg.locator('[data-release-status=ready] a[href*="#class-seat="]').count(),1);
 assert.equal(await dlg.locator('[data-release-status=ready] .qr svg').first().count(),1);
 assert.equal(await p.evaluate(()=>teacherStage),'study');
 // Retry: A already open, B recovered by read-back, C still missing roster.
 await dlg.getByRole('button',{name:'重試／發放所選班級'}).click();
 await dlg.getByText(/已確認 2／3 班的活動開放/).first().waitFor();
 assert.equal(calls.snapshot.length,1);assert.equal(calls.publish.filter(v=>v.p_class===b).length,1);assert.equal(calls.publish.filter(v=>v.p_class===a).length,1);
 assert.equal(await dlg.locator('[data-release-status=link]').count(),1);
 // Roster management returns to exact saved activity, not recognition page.
 await dlg.locator('[data-release-status=roster]').getByRole('button',{name:'管理此班座號名冊／入口'}).click();
 await p.locator('#panel-accounts[open]').waitFor();assert.equal(await p.evaluate(()=>teacherStage),'prepare');
 rosterMissing.delete(c);linkMissing.delete(b);
 await p.locator('#release-roster-return').click();
 await dlg.waitFor();assert.equal(await p.evaluate(()=>teacherStage),'study');
 await dlg.getByRole('button',{name:'重試／發放所選班級'}).click();
 await dlg.getByText(/已確認 3／3 班的活動開放；3 班已取得共用座號入口/).first().waitFor();
 assert.equal(saved.size,1);assert.equal(calls.snapshot.length,1);assert.equal(links.length,3);
 assert.equal(await dlg.locator('[data-release-status=ready]').count(),3);
 assert.equal(await p.locator('#publish-class').inputValue(),c,'after batch, focus latest requested class');
 await dlg.getByRole('button',{name:'返回草稿'}).click();await dlg.waitFor({state:'detached'});
 assert.equal(await p.evaluate(()=>teacherStage),'study');assert.equal(await p.locator('#release-batch-result [data-release-status=ready]').count(),3);
 const unavailable=await p.evaluate(async classId=>{const prior=teacherView,session=lastClassRelease.get('study');teacherView={...teacherView,classes:teacherView.classes.filter(x=>x.id!==classId)};try{return await releaseClassActivity(session,classId)}finally{teacherView=prior}},b);
 assert.equal(unavailable.code,'failed');assert.equal(unavailable.url,'');assert.equal(calls.publish.length,5,'unavailable class never writes');
 // Verified source and goals survived edits of unrelated evaluation.
 await p.evaluate(()=>{unit.exam[0].prompt='他週末去哪裡？';});
 await open.click();await dlg.waitFor();assert.equal(await dlg.getByRole('button',{name:'核准內容',exact:true}).isVisible(),false);
 await dlg.getByRole('button',{name:'返回草稿'}).click();await dlg.waitFor({state:'detached'});
 assert.equal(calls.snapshot.length,1);
 // Edit actual study; save independent second version, leave previous class links unchanged.
 await p.locator('#study-edits [data-study-author-prompt]').fill('你星期六想去哪裡？');
 await open.click();await dlg.waitFor();await dlg.getByRole('button',{name:'核准內容',exact:true}).click();
 await dlg.getByText(/已獨立儲存核准自學/).first().waitFor();
 assert.equal(saved.size,2);assert.equal(links.length,3);
 await dlg.getByRole('button',{name:'返回草稿'}).click();await dlg.waitFor({state:'detached'});
 // Precise missing goal should not redirect automatically; return button exact.
 await p.evaluate(()=>{planOK=false;$('approval').checked=false;});
 await open.click();await dlg.getByText(/教材分區已核對；只剩確認教學目標/).waitFor();
 assert.equal(await p.evaluate(()=>teacherStage),'study');
 await dlg.getByRole('button',{name:'只補缺少的目標／級別設定'}).click();
 assert.equal(await p.evaluate(()=>prepAt),2);
 await p.locator('#approval').check();await p.getByRole('button',{name:'返回自學核准與發放'}).click();await dlg.waitFor();
 assert.equal(await p.evaluate(()=>teacherStage),'study');
 await dlg.getByRole('button',{name:'返回草稿'}).click();await dlg.waitFor({state:'detached'});
 // Assessment has same approval and class picker workflow.
 {const navToggle=p.locator('#staff-navigation-toggle');if(await navToggle.isVisible()&&await navToggle.getAttribute('aria-expanded')==='false')await navToggle.click();await p.getByRole('link',{name:/學習評量/}).click();}
 await p.locator('#independent-release-exam').click();await dlg.waitFor();
 await dlg.getByRole('button',{name:'核准內容',exact:true}).click();
 await dlg.getByText(/已獨立儲存核准評量/).first().waitFor();assert.equal(saved.size,3);
 await dlg.getByRole('button',{name:'發放給學生',exact:true}).click();
 await dlg.getByText(/已確認 1／1 班的活動開放；1 班已取得共用座號入口/).first().waitFor();
 assert.equal(calls.snapshot.length,3);assert.equal(links.length,4);
 await dlg.getByRole('button',{name:'返回草稿'}).click();await dlg.waitFor({state:'detached'});
 assert.equal(await p.evaluate(()=>teacherStage),'exam');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 assert.deepEqual(errors,[]);assert.deepEqual(calls.unsupported,[]);
 console.log('PASS release workflow',viewport.width,'no-focus error/success, multi-class same immutable version, ambiguous-response read-back/no duplicate, roster handoff/resume, explicit shared seat links, precise gate, separate study and exam approval.');
 await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{for(const viewport of [{width:1440,height:900},{width:390,height:844}])await scenario(b,viewport)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
