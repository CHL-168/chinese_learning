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
  const calls=[],errors=[];let quotaFail=true,recoveryFail=true,saved=null,revision=0;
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
    calls.push({subtype,count,revision:stage.revision});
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
  await stage('單句理解').click();await progress.getByText(/本批 2／2 題完成，整卷 2／20/).waitFor({timeout:9000}).catch(async e=>{throw Error('Stage status: '+await progress.innerText()+'; '+await p.locator('#note').innerText()+'; calls '+JSON.stringify(calls)+'; '+e.message)});
  const original=await p.evaluate(()=>JSON.stringify(unit.exam));A.equal(saved.items.length,2);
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
  A.equal(calls.length,11);A.equal(revision,9);A.equal(saved.items[0].prompt,JSON.parse(original)[0].prompt);
  A.equal(new Set(saved.items.map(x=>x.itemId)).size,20);
  await inspect.click();await dlg.getByText(/共 20 題/).waitFor();A.equal(await dlg.locator('details').count(),20);await dlg.getByRole('button',{name:'關閉整卷檢視'}).click();
  // Exact-length paper can enter a teacher-only trial. Missing media and pending
  // review are clearly listed; they may not be answered as normal test items.
  await p.getByRole('button',{name:'整卷試答（學生視角）'}).click();
  const trial=p.getByRole('dialog',{name:'整卷試答'});await trial.locator('#q20-start').waitFor();await trial.locator('#q20-start').click();
  await trial.locator('#q20-skip').waitFor();A.equal(await trial.locator('#q20-next').isEnabled().catch(()=>false),false);
  await trial.getByRole('button',{name:'結束試答'}).click();
  await p.getByLabel('卷型',{exact:true}).selectOption('lesson');A.match(await p.locator('#exam').innerText(),/原先題目/);
  A.deepEqual(errors,[]);console.log('PASS teacher entry, staged 20-item generation, quota failure preserves earlier rows/revisions, malformed batch retries, preview and missing-media trial protection, original short assessment preserved');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
