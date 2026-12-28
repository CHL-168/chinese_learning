const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'launch.html'),'utf8'),origin='https://deck-r94.test',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const id=n=>'11111111-2222-4333-8444-'+String(n).padStart(12,'0'),owner=id(1),classes=[{id:id(2),label:'甲班'},{id:id(3),label:'乙班'}], source='【詞彙】\n交通｜jiāotōng｜traffic\n公園｜gōngyuán｜park\n【篇章】\n明天我們坐公車去公園。大家想在公園看書，也可以一起散步。如果下雨，我們改去圖書館。';
const slides=[{title:'詞彙呈現',studentTitle:'認識交通',questions:[{prompt:'他要去哪裡？',answer:'公園'}],lines:[{zh:'我們坐公車去公園。'}],vocab:[{w:'交通'}],lessonTiming:{phase:'詞彙・呈現',phaseId:'ppp-lex',stage:'P1',groupLabel:'交通工具',groupKey:'transport'}},{title:'詞彙練習',studentTitle:'去哪裡',questions:[{prompt:'你想去哪裡？',answer:'公園'}],lines:[],lessonTiming:{phase:'詞彙・練習',phaseId:'ppp-lex',stage:'P2',groupLabel:'交通工具',groupKey:'transport'}}];
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 const ctx=await b.newContext({viewport}),p=await ctx.newPage(),errors=[],approved=new Map(),requests=new Map(),shares=[],calls=[];let rejectSecond=true,acceptConfirm=true;
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>acceptConfirm?d.accept():d.dismiss());p.setDefaultTimeout(15000);
 await p.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url()),op=u.pathname.split('/').pop().replace('huayu_launch_','');
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,origin))return;
  if(u.origin===origin){if(u.pathname==='/'||u.pathname==='/launch.html')return r.fulfill({body:html,contentType:'text/html'});const f=path.join(root,decodeURIComponent(u.pathname));if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});return r.fulfill({status:404})}
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
  const q=req.postDataJSON()||{};let j={ok:true};
  if(op==='token')j={access_token:'isolated',user:{id:owner}};
  if(op==='dashboard')j={allowed:true,units:[...approved].map(([i,v])=>({id:i,title:v.title,level:v.level})),learners:[],links:[],work:[]};
  if(op==='history')j={classes,work:[],assignments:[]};
  if(op==='snapshot_list')j=[];
  if(op==='deck_snapshot_list')j=[...requests].map(([request,id])=>({id,kind:'slides',request}));
  if(op==='library_archive')j={items:[],ids:[]};if(op==='class_links')j={links:[]};
  if(op==='deck_snapshot'){
   calls.push({op,request:q.p_request});assert.equal(q.p_data.slides.length,2);assert.deepEqual(q.p_data.study,[]);assert.deepEqual(q.p_data.exam,[]);assert.equal(q.p_data.sourceChecked,true);assert.equal(q.p_data.source,source);
   const found=requests.get(q.p_request);const i=found||id(20+approved.size);if(found)assert.deepEqual(approved.get(i),q.p_data);else{requests.set(q.p_request,i);approved.set(i,structuredClone(q.p_data));}
   j={id:i,kind:'slides',existing:!!found};
  }
  if(op==='deck_share_manage'){
   assert.ok(approved.has(q.p_unit));
   if(q.p_action==='list')j={ok:true,shares:shares.filter(r=>r.unit===q.p_unit)};
   if(q.p_action==='issue'){
    calls.push({op,unit:q.p_unit,class:q.p_class});
    if(q.p_class===classes[1].id&&rejectSecond)return r.fulfill({status:403,headers,json:{code:'42501'}});
    let row=shares.find(x=>x.unit===q.p_unit&&x.class_id===q.p_class);
    if(!row){row={id:id(40+shares.length),unit:q.p_unit,class_id:q.p_class,class_label:classes.find(c=>c.id===q.p_class).label,token:(shares.length+1).toString(16).repeat(64),persistent:true,created:'2026-12-27T00:00:00Z',closed:false};shares.push(row)}
    j={ok:true,id:row.id,token:row.token};
   }
  }
  if(op==='reload'){j={...approved.get(q.p_unit),snapshotKind:'slides'};}
  if(op==='class_seat_manage'){assert.equal(q.p_action,'issue');j={ok:true,token:(q.p_class===classes[0].id?'a':'b').repeat(64)}}
  if(op==='save'||op==='snapshot'||op==='publish_class')throw Error('deck publication must not replace course or use study/exam routes');
  return r.fulfill({headers,json:j});
 });
 await p.goto(origin+'/launch.html');await p.fill('#who','teacher@example.test');await p.fill('#pass','fixture');await p.locator('#form button').click();await p.locator('#prep-steps').waitFor();
 // Initial source has actually been checked; incomplete deck, empty study and exam.
 await p.evaluate(({source,slides})=>{newSource(source,'原創交通教材');sourceReview.checked=sourceReview.parts.map(()=>true);drawSourceReview();$('tbcl').value='3';adjustGoals(['能說出交通工具']);takeHeader();planOK=true;syncHeader(true);unit.slides=slides;unit.study=[];unit.exam=[];renderItems();prepShow(4,false);drawDeck();},{source,slides});
 // Exercise actual class portal helper if present; otherwise a fixture of its agreed interface.
 await p.evaluate(()=>{if(typeof classSeatInvite!=='function')window.classSeatInvite=async id=>{const x=await api('class_seat_manage',{p_action:'issue',p_class:id});return location.origin+location.pathname+'#class-seat='+x.token;};});
 assert.equal(await p.locator('#slide-viewer').getAttribute('data-outline'),'collapsed');assert(await p.locator('#slide-editor-nav').isVisible());
 const nav=p.locator('#slide-editor-nav');await nav.locator('[data-class-phase]').selectOption('2');assert.equal(await p.evaluate(()=>deckIndex),1);
 const previewWidth=await p.locator('#slide-stage').evaluate(x=>x.getBoundingClientRect().width);
 if(viewport.width===1440)assert(previewWidth>940,'full-width preview '+previewWidth);
 await p.locator('#slide-outline-expand').click();const outline=p.locator('#slide-outline-dialog[open]');await outline.waitFor();
 assert.equal(await outline.locator('.slide-thumb-item').count(),2);
 await outline.getByRole('searchbox',{name:'搜尋簡報'}).fill('認識交通');assert.equal(await outline.locator('.slide-thumb-item:not([hidden])').count(),1);
 await outline.locator('.slide-thumb').filter({hasText:'認識交通'}).click();await outline.waitFor({state:'hidden'});assert.equal(await p.evaluate(()=>deckIndex),0);
 acceptConfirm=false;await p.locator('#start-classroom').click();assert.equal(await p.locator('#classroom-presenter').count(),0);
 acceptConfirm=true;await p.locator('#start-classroom').click();await p.locator('#classroom-presenter').waitFor();
 assert.equal(await p.locator('#classroom-presenter [data-class-pos]').innerText(),'第 1／2 張');assert.equal(calls.length,0);
 await p.locator('[data-class-close]').click();assert.equal(await p.locator('#open-class-question').isDisabled(),true);await p.locator('#approve-slide-deck').click();
 const dlg=p.locator('#slide-approval-dialog[open]');await dlg.waitFor();assert.match(await dlg.innerText(),/目前已有的 2 張/);await dlg.getByRole('button',{name:'核准內容',exact:true}).click();await dlg.waitFor({state:'hidden'});
 assert.equal(shares.length,0);await p.locator('#open-class-question').click();
 await p.waitForFunction(()=>document.querySelector('#classroom-question-controls fieldset input')?.disabled===false);
 assert.match(await p.locator('#slide-version').textContent(),/已核准/);
 await p.locator('#classroom-question-controls input[value="'+classes[0].id+'"]').check();await p.locator('#classroom-question-controls input[value="'+classes[1].id+'"]').check();
 await p.getByRole('button',{name:'分享給所選班級'}).click();
 await p.waitForFunction(()=>document.querySelector('#classroom-question-controls').textContent.includes('已確認 1／2 班'));
 assert.equal(await p.locator('.deck-share-result[data-result=success]').count(),1);assert.equal(await p.locator('.deck-share-result[data-result=failed]').count(),1);
 assert.match(await p.locator('.deck-share-result[data-result=success] a').first().getAttribute('href'),/#class-seat=a{64}$/);
 assert.equal(await p.locator('#classroom-question-controls input[value="'+classes[0].id+'"]').isChecked(),false);
 assert.equal(await p.locator('#classroom-question-controls input[value="'+classes[1].id+'"]').isChecked(),true);
 rejectSecond=false;await p.getByRole('button',{name:'分享給所選班級'}).click();await p.waitForFunction(()=>document.querySelector('#classroom-question-controls').textContent.includes('已確認 1／1 班'));
 assert.equal(shares.length,2);assert.equal(approved.size,1);assert(shares.every(s=>s.unit===id(20)));
 const draft=await p.evaluate(()=>JSON.parse(JSON.stringify(prepSnapshot())));
 await p.evaluate(draft=>{restorePrepSnapshot(draft,teacherView);},draft);
 await p.waitForFunction(()=>approvedDeckId()!=='');
 assert.equal(await p.evaluate(()=>approvedDeckId()),id(20));assert.equal(calls.filter(x=>x.op==='deck_snapshot').length,1);
 // Modify draft; new version is explicit, old version and student routes unchanged.
 await p.locator('#toggle-slide-edit').click();await p.fill('#slide-edit-title','微調後的內容');await p.getByRole('button',{name:'儲存本頁草稿'}).click();
 assert.match(await p.locator('#slide-version').textContent(),/尚未核准/);assert.equal(approved.get(id(20)).slides[0].studentTitle,'認識交通');
 await p.locator('#approve-slide-deck').click();await p.locator('#slide-approval-dialog [type=button]').filter({hasText:'核准內容'}).click();await p.locator('#slide-approval-dialog').waitFor({state:'detached'});
 assert.equal(approved.size,2);assert.equal(approved.get(id(21)).slides[0].studentTitle,'微調後的內容');assert.equal(shares.length,2);
 assert.equal(await p.evaluate(()=>unit.slides.length),2);assert.equal(await p.evaluate(()=>unit.study.length),0);
 // Reuse all 98 actual public textbook slides in the isolated teacher editor.
 const full=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json'),'utf8')).slides;assert.equal(full.length,98);
 await p.evaluate(slides=>{unit.slides=slides;deckIndex=0;renderItems();drawDeck();},full);
 assert.equal(await p.locator('#slide-editor-nav [data-class-jump] option').count(),98);
 await p.locator('#slide-outline-expand').click();
 assert.equal(await outline.locator('.slide-thumb-item').count(),98);
 await outline.getByRole('searchbox',{name:'搜尋簡報'}).fill('科技生活調查活動');
 assert.equal(await outline.locator('.slide-thumb-item:not([hidden])').count(),1);
 assert.equal(await outline.evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
 assert.equal(await outline.locator('.slide-thumb-item:not([hidden])').evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
 await outline.getByRole('button',{name:/第 98 張：科技生活調查活動/}).click();
 assert.equal(await p.evaluate(()=>deckIndex),97);
 await p.locator('#slide-present-toggle').click();const clean=p.locator('#classroom-presenter');
 await clean.waitFor();assert.equal(await clean.locator('.classroom-shell').evaluate(x=>x.classList.contains('classroom-clean-projection')),true);
 assert.equal(await clean.locator('#classroom-teacher-tools').isVisible(),false);await clean.locator('[data-class-close]').click();
 assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 console.log('PASS teacher '+viewport.width+'px: full-width top navigation, explicit projection cancel/confirm, independent partial snapshot, two-class partial retry, common seat portal link, source/old version preserved, 98-page outline no clipping and clean projection');
 await ctx.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
