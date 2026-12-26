// CHROMIUM_PATH=/path/to/chromium node tests/quick-paper-ui.cjs
const A=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||__dirname+'/../launch.html','utf8');
const app='https://fixture.test',title='週末計畫測試',goal='可以安排週末活動';
const courseId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const course={title,source:'週末計畫\n小安：週末去哪裡？\n小林：我想去圖書館。\n小安：你想搭車還是走路？\n小林：搭車比較方便。',sourceChecked:true,slides:[],study:[],exam:[{type:'reading',prompt:'原先題目',stimulus:'我去圖書館。',options:['甲','乙'],answer:0}],goals:[goal],goal,minutes:50,level:'A2',tbcl:'3',method:'任務型'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.CHROMIUM,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage(),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
  const calls=[],errors=[];let quotaFail=true,recoveryFail=true,flipInFlight=true,saved=null,revision=0;let prepSaved=null,prepRevision=0,prepFail=false;const prepId='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(25000);
  await ctx.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url());
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
   if(u.origin===app)return r.fulfill({body:u.pathname.includes('/vendor/')?'':html,contentType:u.pathname.includes('/vendor/')?'application/javascript':'text/html;charset=UTF-8'});
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
   const path=u.pathname.split('/').pop().replace('huayu_launch_',''),args=q.postDataJSON()||{};
   if(path==='huayu-exam-batch'){
    const stage=args.examBatch;A(stage&&stage.band==='A'&&stage.tbcl==='3');const {type,subtype,count,optionCount}=stage;
    A.equal(await p.evaluate(()=>beginPrepBatch(unit,'study-audio')),null,'paid assessment request must hold shared lease');
    calls.push({subtype,count,revision:stage.revision});
    if(subtype==='a-read-sentence'&&flipInFlight){flipInFlight=false;await p.evaluate(()=>{unit.goal+='（生成期間異動）'});}
    if(subtype==='a-read-picture'&&quotaFail){quotaFail=false;return r.fulfill({status:429,headers,json:{error:'teacher_limit',code:'teacher_limit'}});}
    if(subtype==='a-read-comprehension'&&recoveryFail){recoveryFail=false;return r.fulfill({headers,json:{draft:{exam:[]}}});}
    if(subtype==='a-read-comprehension')A(stage.revision.includes('實際收到 0 題'));
    const rows=Array.from({length:count},(_,j)=>{
     const prompt='週末'+subtype+'第'+(j+1)+'題：他要去哪裡？';
     let stimulus='星期六我們去圖書館。活動 '+subtype+' '+(j+1)+'。';
     if(subtype==='a-list-qa')stimulus='男生：第'+(j+1)+'次你要去哪裡？\n女生：去圖書館。';
     if(subtype==='a-list-dialogue-picture')stimulus='男生：第'+(j+1)+'次要去哪裡？\n女生：去圖書館。\n男生：什麼時候？\n女生：星期六。';
     const options=type==='speaking'?[]:['圖書館','公園','車站','學校'].slice(0,optionCount);
     return {type,tocflType:subtype,prompt,stimulus,options,answer:type==='speaking'?null:0,reason:type==='speaking'?'我想去圖書館，因為可以看書。':'講稿說「去圖書館」。'};
    });
    return r.fulfill({headers,json:{draft:{exam:rows}}});
   }
   if(path==='prep_drafts'){
    if(args.p_action==='read')return r.fulfill({headers,json:{id:prepId,revision:prepRevision,snapshot:prepSaved}});
    if(args.p_action==='save'){
     if(prepFail&&prepRevision>=1)return r.fulfill({status:409,headers,json:{code:'40001',message:'fixture conflict'}});
     A.equal(args.p_id,prepRevision?prepId:null);A.equal(args.p_revision,prepRevision||null);
     prepSaved=structuredClone(args.p_data);prepRevision++;return r.fulfill({headers,json:{id:prepId,revision:prepRevision}});
    }
    throw Error('Unexpected prep mutation '+args.p_action);
   }
   if(path==='exam_paper_draft'){
    if(args.p_action==='load')return r.fulfill({headers,json:{ok:true,data:saved,rev:revision}});
    if(args.p_action==='save'){
     A.equal(args.p_unit,courseId);A.equal(args.p_paper,'half');A.equal(args.p_rev,revision);
     saved=structuredClone(args.p_data);revision++;return r.fulfill({headers,json:{ok:true,rev:revision}});
    }
    throw Error('Unexpected paper mutation '+args.p_action);
   }
   A(!['save','snapshot','class_publish'].includes(path),'teacher trial must not publish');
   const json={token:{access_token:'fixture',user:{id:'11111111-1111-4111-8111-111111111111'}},dashboard:{allowed:true,units:[{id:courseId,title}],learners:[],links:[],work:[]},history:{classes:[],assignments:[],work:[]},reload:course}[path]||{ok:true};
   return r.fulfill({headers,json});
  });
  await p.goto(app+'/#courses');await p.fill('#who','teacher@example.com');await p.fill('#pass','fake-password');await p.click('#form button');
  await p.getByRole('button',{name:'開啟課程',exact:true}).click();await p.getByRole('link',{name:/學習評量/}).click();
  A.equal(await p.getByLabel('卷型',{exact:true}).inputValue(),'lesson');
  A.equal(await p.evaluate(()=>examPaperPlan({exam:[]})),'half');
  A.equal(await p.evaluate(()=>examPaperPlan({exam:[],examPaper:'lesson'})),'half');
  A.equal(await p.evaluate(()=>examPaperPlan({exam:[{type:'reading'}],examPaper:'lesson'})),'lesson');
  A.equal(await p.evaluate(()=>examPaperPlan({exam:[],examPaper:'full'})),'full');
  A.equal(await p.evaluate(()=>unitAssessmentCounts({exam:Array.from({length:20},(_,i)=>({type:i<9?'reading':i<18?'listening':'speaking'}))})) ,true);
  A.equal(await p.evaluate(()=>unitAssessmentCounts({exam:Array.from({length:20},()=>({type:'reading'}))})),false);
  A.match(await p.evaluate(()=>{try{assertExamReleaseReady({examPaper:'half',exam:Array.from({length:20},()=>({type:'reading'}))})}catch(e){return e.message}}),/閱讀 9、聽力 9、口語 2/);
  await p.getByLabel('卷型',{exact:true}).selectOption('half');
  A.match(await p.getByLabel('卷型',{exact:true}).locator('option:checked').innerText(),/單元評量 · 20 題/);
  const inspect=p.getByRole('button',{name:'整卷檢視',exact:true}),dlg=p.getByRole('dialog',{name:'整卷檢視'});
  const progress=p.locator('[data-exam-paper-progress]'),stage=name=>p.getByRole('button',{name:'生成本題型：'+name,exact:true});
  // A scene/audio batch already has the whole private prep snapshot lease.
  // Assessment generation and manual saves must not enter; pure inspect is still usable.
  await p.evaluate(()=>{window.otherLease=beginPrepBatch(unit,'scene')});
  await stage('單句理解').click();A.equal(calls.length,0);
  await p.getByRole('button',{name:'儲存評量草稿',exact:true}).click();A.equal(revision,0);A.equal(prepRevision,0);
  await p.evaluate(()=>endPrepBatch(otherLease));
  await stage('單句理解').click();await progress.getByText(/工作區已變更/).waitFor();
  A.equal(await p.evaluate(()=>unit.exam.length),0);A.equal(saved,null);
  await p.evaluate(g=>{unit.goal=g;renderItems()},goal);
  await stage('單句理解').click();await progress.getByText(/本批 2／2 題完成，整卷 2／20/).waitFor({timeout:9000}).catch(async e=>{throw Error('Stage status: '+await progress.innerText()+'; '+await p.locator('#note').innerText()+'; calls '+JSON.stringify(calls)+'; '+e.message)});
  const original=await p.evaluate(()=>JSON.stringify(unit.exam));A.equal(saved.items.length,2);A(saved.items.every(q=>/^v1:[a-f0-9]{16}$/.test(q.sourceBinding)));A.equal(await p.evaluate(()=>JSON.parse(sessionStorage.getItem(prepUserKey)).unit.exam.length),2);A.equal(await p.evaluate(()=>JSON.parse(sessionStorage.getItem(prepUserKey)).pending.length),2);
  const priorGoal=await p.evaluate(()=>goalRows()[0]);await p.evaluate(()=>{$('goal-list').querySelector('textarea').value+='（新目標）';takeHeader();renderItems()});
  await stage('看圖理解').click();await progress.getByText(/原評量題來源未確認或教材/).waitFor();
  A.equal(calls.length,2);A.equal(await p.evaluate(()=>JSON.stringify(unit.exam)),original);A.equal(saved.items.length,2);
  await p.evaluate(goal=>{$('goal-list').querySelector('textarea').value=goal;takeHeader();renderItems()},priorGoal);
  // Simulate losing the ephemeral revision cache on a page reload. Existing
  // private rows must be loaded before another paid batch, not discovered only
  // after generation. The original revision remains unchanged.
  await p.evaluate(()=>examDraftRevision.delete(unit));
  await stage('看圖理解').click();await progress.getByText(/已有私人草稿/).waitFor();A.equal(calls.length,2);A.equal(revision,1);
  await p.getByRole('button',{name:'讀回評量草稿',exact:true}).click();await p.locator('#note').filter({hasText:'已讀回'}).waitFor();
  A.equal(await p.evaluate(()=>JSON.stringify(unit.exam)),original);
  revision++; // another mocked teacher tab saved the same rows at a new revision
  await stage('看圖理解').click();await progress.getByText(/已在其他視窗更新/).waitFor();A.equal(calls.length,2);A.equal(revision,2);
  await p.getByRole('button',{name:'讀回評量草稿',exact:true}).click();await p.locator('#note').filter({hasText:'已讀回'}).waitFor();
  await stage('看圖理解').click();await progress.getByText(/24 小時用量已達上限/).waitFor();
  A.equal(await p.evaluate(()=>JSON.stringify(unit.exam)),original);A.equal(saved.items.length,2);
  const langs=['en','vi','id','ja','zh-Hant'],errorMsgs=['Not completed: this teacher account reached its 24-hour quota. Original assessment draft unchanged.','Chưa hoàn thành: tài khoản giáo viên đạt giới hạn 24 giờ. Bản nháp đánh giá gốc không đổi.','Belum selesai: akun guru mencapai batas 24 jam. Draf penilaian asli tidak berubah.','未完了：教師アカウントの24時間使用上限に達しました。元の評価下書きは変更されません。',null];
  for(let k=0;k<langs.length;k++){
   await p.locator('#aom-interface-language').selectOption(langs[k]);
   if(errorMsgs[k])A.equal(await progress.innerText(),errorMsgs[k]);else A.match(await progress.innerText(),/24 小時用量已達上限/);
   A.equal(await p.evaluate(()=>JSON.stringify(unit.exam)),original);A.equal(saved.items.length,2);
  }
  await inspect.click();await dlg.getByText(/單句理解|第1題/).first().waitFor();await dlg.getByRole('button',{name:'關閉整卷檢視'}).click();
  const stages=[['看圖理解',4],['閱讀理解',9],['看圖回答',11],['問答理解',13],['對話理解・圖片',15],['對話理解・文字',18],['回答問題',19],['經驗描述',20]];
  for(const [name,n] of stages){
   await stage(name).click();await progress.getByText(new RegExp('整卷 '+n+'／20 題')).waitFor();
   A.equal(await p.evaluate(()=>unit.exam.length),n);A.equal(saved.items.length,n);
  }
  A.equal(calls.length,12);A.equal(revision,10);A.equal(saved.items[0].prompt,JSON.parse(original)[0].prompt);
  A.equal(new Set(saved.items.map(x=>x.itemId)).size,20);
  A.equal(await p.evaluate(()=>{takeHeader();return staleExamSourceRows(unit).length}),0,'normalizing the header for release must not invalidate the same approved source');
  await inspect.click();await dlg.getByText(/共 20 題/).waitFor();A.equal(await dlg.locator('details').count(),20);await dlg.getByRole('button',{name:'關閉整卷檢視'}).click();
  // Exact-length paper can enter a teacher-only trial. Missing media and pending
  // review are clearly listed; they may not be answered as normal test items.
  await p.getByRole('button',{name:'整卷試答（學生視角）'}).click();
  const trial=p.getByRole('dialog',{name:'整卷試答'});await trial.locator('#q20-start').waitFor();await trial.locator('#q20-start').click();
  await trial.locator('#q20-skip').waitFor();A.equal(await trial.locator('#q20-next').isEnabled().catch(()=>false),false);
  await trial.getByRole('button',{name:'結束試答'}).click();
  // After restoring a private revision against a changed source, no old item
  // can silently qualify for release. Teacher may re-review a row without
  // changing its question ID, contents or media reference.
  const changedSource=course.source+'\n新教材補充：週末去市場。';
  await p.evaluate(src=>{unit.source=src;$('source').value=src;sourceReview.text=src;sourceReview.parts=[src];sourceReview.checked=[true];unit.sourceChecked=true;renderItems()},changedSource);
  const knownAsset='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab';saved.items[0].imageId=knownAsset;
  const oldRow=structuredClone(saved.items[0]);delete saved.items[1].sourceBinding;
  await p.getByRole('button',{name:'讀回評量草稿',exact:true}).click();
  await p.locator('#note').filter({hasText:'已讀回'}).waitFor();
  A.equal(await p.evaluate(()=>staleExamSourceRows(unit).length),20);
  A.match(await p.evaluate(()=>{try{assertExamReleaseReady(unit)}catch(e){return e.message}}),/來源未確認|教材、教學目標已變更/);
  await p.getByRole('button',{name:'核准並發放單元評量',exact:true}).click();
  const release=p.getByRole('dialog',{name:'確認發放評量'});
  await release.getByText(/來源未確認|教材、教學目標已變更/).waitFor();
  A.equal(await release.getByRole('button',{name:'核准並發給此班'}).count(),0);
  await release.getByRole('button',{name:'返回草稿'}).click();
  await p.locator('[data-exam-next=picker]').selectOption('0');
  await p.getByRole('button',{name:'核對本題與目前教材',exact:true}).click();
  const sourceDialog=p.getByRole('dialog',{name:'核對評量題與目前教材'});
  await sourceDialog.getByText(/新教材補充：週末去市場/).waitFor();
  await p.evaluate(()=>{window.otherLease=beginPrepBatch(unit,'study-audio')});
  await sourceDialog.getByRole('button',{name:'確認本題仍適用目前教材'}).click();
  A.equal(await p.evaluate(()=>staleExamSourceRows(unit).length),20);
  A.equal(await sourceDialog.isVisible(),true);
  await p.evaluate(()=>endPrepBatch(otherLease));
  await sourceDialog.getByRole('button',{name:'確認本題仍適用目前教材'}).click();
  A.equal(await p.evaluate(()=>staleExamSourceRows(unit).length),19);
  const rebound=await p.evaluate(()=>unit.exam[0]);A.notEqual(rebound.sourceBinding,oldRow.sourceBinding);delete rebound.sourceBinding;delete oldRow.sourceBinding;delete oldRow.reviewKey;delete oldRow.reviewAudio;A.deepEqual(rebound,oldRow);A.equal(rebound.imageId,knownAsset);
  A.equal(saved.items[0].sourceBinding,JSON.parse(original)[0].sourceBinding);
  // Re-review all remaining retained questions (including a legacy unbound
  // item). Only after each confirmation does the source gate disappear;
  // missing media and pending answer gates still prevent release.
  const originalRows=await p.evaluate(()=>unit.exam.map(({sourceBinding,sourceLevel,sourceTbcl,...row})=>row));
  for(let i=1;i<20;i++){
   await p.locator('[data-exam-next=picker]').selectOption(String(i));
   await p.getByRole('button',{name:'核對本題與目前教材',exact:true}).click();
   await p.getByRole('dialog',{name:'核對評量題與目前教材'}).getByRole('button',{name:'確認本題仍適用目前教材'}).click();
   A.equal(await p.evaluate(()=>staleExamSourceRows(unit).length),19-i);
  }
  A.deepEqual(await p.evaluate(()=>unit.exam.map(({sourceBinding,sourceLevel,sourceTbcl,...row})=>row)),originalRows);
  A.equal(await p.evaluate(()=>new Set(unit.exam.map(q=>q.sourceBinding)).size),1);
  A.match(await p.evaluate(()=>{try{assertExamReleaseReady(unit)}catch(e){return e.message}}),/圖音|圖片|影片/);
  await p.getByRole('button',{name:'核准並發放單元評量',exact:true}).click();
  await p.getByRole('dialog',{name:'確認發放評量'}).getByText(/圖音|圖片|影片/).first().waitFor();
  A.equal(await p.getByRole('dialog',{name:'確認發放評量'}).getByRole('button',{name:'核准並發給此班'}).count(),0);
  await p.getByRole('dialog',{name:'確認發放評量'}).getByRole('button',{name:'返回草稿'}).click();
  await p.getByLabel('卷型',{exact:true}).selectOption('lesson');A.match(await p.locator('#exam').innerText(),/原先題目/);
  // A freshly checked material has no approved course ID yet; its validated
  // batches must use the existing private prep-draft checkpoint instead.
  await p.evaluate(()=>{unit={...unit,exam:[],examPaper:'half'};active=null;releaseEditorSnapshot=null;durablePrep=null;assessmentEditorUnit=unit;assessmentEditorIndex=0;renderItems()});
  const beforeNew=calls.length;prepFail=true;
  await stage('單句理解').click();await progress.getByText(/資料庫暫存尚未確認/).waitFor();
  A.equal(calls.length,beforeNew+1);A.equal(prepRevision,1);A.equal(await p.evaluate(()=>unit.exam.length),2);
  A.equal(await p.evaluate(()=>JSON.parse(sessionStorage.getItem(prepUserKey)).unit.exam.length),2);
  await stage('看圖理解').click();await progress.getByText(/另一分頁已更新教材庫草稿/).waitFor();A.equal(calls.length,beforeNew+1);
  prepFail=false;
  await stage('看圖理解').click();await progress.getByText(/整卷 4／20 題/).waitFor();
  A.equal(calls.length,beforeNew+2);A.equal(prepRevision,3);A.equal(prepSaved.unit.exam.length,4);A.equal(prepSaved.pending.length,4);
  A.equal(new Set(prepSaved.unit.exam.map(q=>q.itemId)).size,4);
  await p.getByRole('button',{name:'儲存評量草稿',exact:true}).click();await p.locator('#note').filter({hasText:'已儲存並核對讀回'}).waitFor();A.equal(prepRevision,4);A.equal(prepSaved.unit.exam.length,4);
  A.deepEqual(errors,[]);console.log('PASS teacher entry, staged 20-item generation, quota failure preserves earlier rows/revisions, malformed batch retries, preview and missing-media trial protection, original short assessment preserved; in-flight context invalidation, legacy/stale source re-review and retained original rows/media, actual no-release guard, new-material durable checkpoint, conflict pause/resume and explicit readback verified');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
