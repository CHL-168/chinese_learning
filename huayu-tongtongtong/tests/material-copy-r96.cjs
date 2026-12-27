const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const app='https://material-copy.test/',html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8');
const id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const original=id(10),deckId=id(20),studyId=id(21),examId=id(22),badId=id(23),copyId=id(30),pic=id(40),audio=id(41);
const source='【詞彙】\n今天、明天、圖書館、一起去。這些是要練習的詞彙。\n\n---\n\n【篇章】\n星期六早上，我和朋友一起去圖書館讀書。下午我們討論週末的計畫，明天再去公園。';
const attribution={author:'測試作者',title:'教材原文',publisher:'出版社',url:'https://example.org/material'};
const shell={title:'原教材',source,sourceChecked:true,tbcl:'3',level:'A2',method:'構式型',minutes:50,goals:['能說明行程'],goal:'1. 能說明行程',tbclConfirmed:true,tbclExtras:[],sourceAttribution:attribution,materialLibraryId:original,slides:[],study:[],exam:[]};
const deck={...shell,title:'原簡報',snapshotKind:'slides',slides:[{title:'原簡報頁',studentTitle:'週末計畫',imageId:pic,questions:[{prompt:'去哪裡？',answer:'圖書館'}],lines:[],vocab:[]}]};
const study={...shell,title:'原自學',snapshotKind:'study',study:[{prompt:'去哪裡？',stimulus:'圖書館',example:'去圖書館',options:[],media:{enabled:false,audioMediaId:audio}}]};
const exam={...shell,title:'原評量',snapshotKind:'exam',examPaper:'lesson',examBand:'A',exam:[{type:'reading',prompt:'他去哪裡？',stimulus:'他去圖書館。',options:['圖書館','學校'],answer:0,reason:'他去圖書館。'}]};
const bad={...exam,title:'不合版本',source:source+'（修改）'};
const docs=new Map([[deckId,deck],[studyId,study],[examId,exam],[badId,bad]]);
const material={id:original,title:'原教材',sourceAttribution:attribution};
const readiness=[{id:deckId,groupKey:original,scope:'slides',title:deck.title,level:'A2',slides:1,study:0,exam:0,changed:'2026-12-27T00:10:00Z'},{id:studyId,groupKey:original,scope:'study',title:study.title,level:'A2',slides:0,study:1,exam:0,changed:'2026-12-27T00:10:00Z'},{id:examId,groupKey:original,scope:'exam',title:exam.title,level:'A2',slides:0,study:0,exam:1,changed:'2026-12-27T00:10:00Z'},{id:badId,groupKey:original,scope:'exam',title:bad.title,level:'A2',slides:0,study:0,exam:1,changed:'2026-12-27T00:00:00Z'}];
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const p=await b.newPage({viewport}),errors=[],writes=[],reads=[];let saved=null,revision=0;
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(10000);
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
  await p.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url()),op=u.pathname.split('/').pop().replace('huayu_launch_','');
   if(u.href===app)return r.fulfill({body:html,contentType:'text/html'});
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
   if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   const a=req.postDataJSON()||{};let json={ok:true};
   if(op==='token')json={access_token:'fixture',user:{id:id(99)}};
   else if(op==='dashboard')json={allowed:true,units:[...docs].map(([id,d])=>({id,title:d.title})),learners:[],links:[],work:[]};
   else if(op==='history')json={classes:[],assignments:[],work:[]};
   else if(op==='material_library'&&a.p_action==='list')json={items:[material]};
   else if(op==='material_packages'||op==='snapshot_list')json=[];
   else if(op==='material_readiness')json=[...readiness,...(saved?[{id:copyId,groupKey:original,scope:'draft',title:saved.controls.title,step:4,revision,slides:1,study:1,exam:1}]:[])];
   else if(op==='reload'){reads.push(a.p_unit);json=docs.get(a.p_unit);assert(json);}
   else if(op==='prep_drafts'&&a.p_action==='list')json={items:[]};
   else if(op==='prep_drafts'&&a.p_action==='save'){writes.push([op,a.p_id,a.p_revision]);if(!saved){assert.equal(a.p_id,null);assert.equal(a.p_revision,null);}else{assert.equal(a.p_id,copyId);assert.equal(a.p_revision,revision);}saved=structuredClone(a.p_data);json={id:copyId,revision:++revision};}
   else if(op==='prep_drafts'&&a.p_action==='read'){assert.equal(a.p_id,copyId);json={id:copyId,revision,snapshot:saved};}
   else if(op==='library_archive')json={items:[],ids:[]};
   else if(op==='class_links')json={links:[]};
   else if(op==='rate_status')json={teacher:0,teacher_limit:500,site:0,site_limit:3000};
   else if(op==='save'||a.p_action==='save'||a.p_action==='discard'||op.includes('huayu-')){writes.push([op,a.p_action]);throw Error('Unexpected write or AI');}
   return r.fulfill({headers,json});
  });
  await p.goto(app);await p.locator('#who').fill('teacher@example.test');await p.locator('#pass').fill('fixture');await p.locator('#form button').click();await p.locator('#prep-steps').waitFor();
  await p.locator('#prep-material-library').click();const card=p.locator('[data-material-outcomes]');await card.waitFor();
  assert(await card.getByRole('button',{name:'複製教材',exact:true}).isVisible());
  if(viewport.width===1440){await p.locator('#aom-interface-language').selectOption('en');await card.getByRole('button',{name:'Duplicate material',exact:true}).waitFor();await p.locator('#aom-interface-language').selectOption('zh-Hant');await card.getByRole('button',{name:'複製教材',exact:true}).waitFor();}

  const version=card.getByRole('combobox',{name:'學習評量版本｜原教材'});assert.match(await version.locator('option').first().textContent(),/原評量/);
  await version.selectOption(badId);await card.getByRole('button',{name:'複製教材',exact:true}).click();let dlg=p.locator('#material-copy-dialog');await dlg.getByRole('button',{name:'建立副本並編輯'}).click();await dlg.locator("p[role=status]").first().filter({hasText:/所選成果的教材原文或程度不同/}).waitFor();assert.deepEqual(writes,[]);await dlg.getByRole('button',{name:'取消'}).click();
  await version.selectOption(examId);await card.getByRole('button',{name:'複製教材',exact:true}).click();
  await dlg.locator('#material-copy-name').fill('甲班課程副本');await dlg.getByRole('button',{name:'建立副本並編輯'}).click();await p.waitForFunction(id=>durablePrep?.id===id,copyId);await p.locator('#prep-step-4').waitFor({state:'visible'});
  assert.equal(await p.locator('#title').inputValue(),'甲班課程副本');assert.deepEqual(writes,[['prep_drafts',null,null]]);
  assert.deepEqual(saved.unit.slides,deck.slides);assert.deepEqual(saved.unit.study,study.study);assert.deepEqual(saved.unit.exam,exam.exam);assert.deepEqual(saved.unit.sourceAttribution,attribution);assert.equal(saved.active,'');assert.equal(saved.saved,false);assert.equal(saved.unit.materialCopyOrigin,original);assert.equal(saved.unit.snapshotKind,undefined);
  assert.equal(await p.evaluate(()=>currentReleaseEditorState()),'draft');assert.ok(!await p.evaluate(()=>approvedDeckId()));
  const layout=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert(layout<=1);
  await p.evaluate(()=>{unit.slides[0].studentTitle='甲班微調';});assert.equal(deck.slides[0].studentTitle,'週末計畫');assert.equal(saved.unit.slides[0].studentTitle,'週末計畫');
  await p.evaluate(()=>savePrepAndLeave());await card.waitFor();
  assert.equal(saved.unit.slides[0].studentTitle,'甲班微調');assert.deepEqual(writes,[['prep_drafts',null,null],['prep_drafts',copyId,1]]);
  await card.getByRole('button',{name:'繼續備課',exact:true}).click();await p.waitForFunction(id=>durablePrep?.id===id&&durablePrep.revision===2,copyId);
  assert.equal(await p.evaluate(()=>unit.slides[0].studentTitle),'甲班微調');assert.equal(deck.slides[0].studentTitle,'週末計畫');
  assert.deepEqual(errors,[]);
  console.log('PASS material copy '+viewport.width+'px: mismatched source rejected, selected three immutable versions, one new draft, no AI/media upload or releases, exact assets/attribution retained, different draft edits.');await p.close();
 }
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
