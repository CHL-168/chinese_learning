const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8'),app='https://material-source-isolated.test/';
const materials=new Map(),drafts=new Map(),rpc=[],faults=[];
const owner='a0000000-0000-4000-8000-000000000001',id=n=>'a0000000-0000-4000-8000-'+String(n).padStart(12,'0');
const one=id(10),two=id(11),draftId=id(20);
const metadata={author:'王老師',date:'2026-12-26',title:'來源甲：交通生活',reviewer:'李老師',publisher:'隔離測試機構',citation:'測試來源引註',url:'https://publisher.example.org/lesson?id=1'};
const original={one:'【課文】\n這份課文說明學生如何搭乘公車、去圖書館、和朋友約時間。'.repeat(3),two:'【課文】\n我們星期六去公園、一起吃午餐，也會討論星期天的活動。'.repeat(3)};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(10000);p.on('pageerror',e=>faults.push(e.message));p.on('dialog',d=>d.accept());
 const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
 await p.route('**/*',async r=>{
  const req=r.request(),url=req.url(),pathname=new URL(url).pathname;
  if(url===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
  if(req.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  if(req.method()!=='POST')return r.fulfill({status:404});
  const x=req.postDataJSON()||{};let json={},status=200;rpc.push({pathname,action:x.p_action,data:x.p_data});
  if(pathname==='/auth/v1/token')json={access_token:'isolated',user:{id:owner}};
  else if(pathname.endsWith('_dashboard'))json={allowed:true,units:[],learners:[],links:[],work:[]};
  else if(pathname.endsWith('_history'))json={classes:[],assignments:[],work:[]};
  else if(/_(snapshot_list|class_links|item_review|library_archive)$/.test(pathname))json={ok:true,items:[]};
  else if(pathname.endsWith('_material_packages'))json=[];
  else if(pathname.endsWith('_material_readiness'))json=[...drafts].map(([id,d])=>({id,title:d.snapshot.controls.title,scope:'draft',groupKey:d.snapshot.unit.materialLibraryId||id,materialId:d.snapshot.unit.materialLibraryId,slides:0,study:0,exam:0,step:d.snapshot.step,revision:d.revision,changed:'2026-12-26',sourceAttribution:d.snapshot.unit.sourceAttribution||null}));
  else if(pathname.endsWith('_prep_drafts')){
   if(x.p_action==='list')json={items:[...drafts].map(([id,d])=>({id,title:d.snapshot.controls.title,step:d.snapshot.step,revision:d.revision,sourceAttribution:d.snapshot.unit.sourceAttribution||null}))};
   else if(x.p_action==='save'){const id=x.p_id||draftId,revision=(drafts.get(id)?.revision||0)+1;drafts.set(id,{snapshot:x.p_data,revision});json={id,revision};}
   else if(x.p_action==='read'){const d=drafts.get(x.p_id);json={id:x.p_id,...d};}
  }else if(pathname.endsWith('_material_library')){
   if(x.p_action==='list')json={items:[...materials].map(([id,m])=>({id,title:m.title,sourceAttribution:m.sourceAttribution||null}))};
   else if(x.p_action==='save'){const id=x.p_id||(materials.size===0?one:two);materials.set(id,structuredClone(x.p_data));json={id};}
   else if(x.p_action==='read')json=materials.get(x.p_id);
  }else{status=404;faults.push('unmocked RPC '+pathname);}
  return r.fulfill({status,json,headers:cors});
 });
 async function login(){if(await p.locator('#who').isVisible()){await p.locator('#who').fill('test@example.test');await p.locator('#pass').fill('fake');await p.locator('#form button').click();}await p.locator('#prep-steps').waitFor();}
 async function seed(title,source){await p.evaluate(({title,source})=>{active='';newSource(source,title);sourceReview.checked=sourceReview.parts.map(()=>true);drawSourceReview();prepShow(1,false);},{title,source});}
 async function editor(){const d=p.locator('#material-source-editor');if(!await d.evaluate(e=>e.open))await d.locator('summary').click();return d;}
 async function sourceCitation(container,dialogId){await container.getByRole('button',{name:'教材來源',exact:true}).click();const modal=p.locator('#'+dialogId+'[open]');await modal.waitFor();const reference=await modal.locator('.material-source-citation').textContent();const href=modal.locator('a');assert.equal(await href.getAttribute('href'),metadata.url);assert.equal(await href.getAttribute('rel'),'noopener noreferrer');assert.equal(await href.getAttribute('referrerpolicy'),'no-referrer');await modal.getByRole('button',{name:'關閉',exact:true}).click();return reference;}
 await p.goto(app);await login();await seed('教材甲',original.one);
 const fields=await editor();
 for(const [k,v] of Object.entries(metadata))await fields.locator('#material-source-'+k).fill(v);
 await fields.locator('#material-source-url').fill('javascript:alert(1)');
 assert.match(await fields.locator('#material-source-status').textContent(),/網址未儲存/);
 assert.equal(await p.evaluate(()=>unit.sourceAttribution?.url||null),null);
 await p.locator('#archive-material').click();await p.waitForFunction(expected=>unit.materialLibraryId===expected,one);
 assert.equal(materials.get(one).sourceAttribution.author,metadata.author);
 assert.equal(materials.get(one).sourceAttribution.url,undefined);
 await fields.locator('#material-source-url').fill(metadata.url);
 await p.locator('#archive-material').click();await p.waitForFunction(()=>!busy);
 assert.deepEqual(materials.get(one).sourceAttribution,metadata);
 // The browser tab draft survives a real reload with metadata unchanged.
 await p.evaluate(()=>storePrepDraft());await p.reload();await login();
 await editor();for(const [k,v] of Object.entries(metadata))assert.equal(await p.locator('#material-source-'+k).inputValue(),v);
 assert.deepEqual(await p.evaluate(()=>unit.sourceAttribution),metadata);
 // A private server draft is saved and read through the actual workbench actions.
 await p.locator('#prep-save-leave').click();await p.waitForFunction(()=>document.querySelector('#material-library-results [data-material-outcomes]'));
 assert.deepEqual(drafts.get(draftId).snapshot.unit.sourceAttribution,metadata);
 const card=p.locator('#material-library-results [data-material-outcomes]').filter({has:p.getByRole('heading',{name:'教材甲',exact:true})});
 await card.getByText(/有備課草稿/).click();await card.getByRole('button',{name:'繼續備課',exact:true}).click();
 await p.waitForFunction(()=>!busy&&durablePrep?.id!==null&&!!durablePrep);
 assert.deepEqual(await p.evaluate(()=>unit.sourceAttribution),metadata);
 // A separate material has no attribution, including no inherited Demo LMIT.
 await seed('教材乙',original.two);await editor();
 for(const k of Object.keys(metadata))assert.equal(await p.locator('#material-source-'+k).inputValue(),'');
 await p.locator('#archive-material').click();await p.waitForFunction(expected=>unit.materialLibraryId===expected,two);
 assert.equal(materials.get(two).sourceAttribution,null);
 await p.locator('#prep-material-library').click();
 const cardOne=p.locator('#material-library-results [data-material-outcomes]').filter({has:p.getByRole('heading',{name:'教材甲',exact:true})});
 const cardTwo=p.locator('#material-library-results [data-material-outcomes]').filter({has:p.getByRole('heading',{name:'教材乙',exact:true})});
 await cardOne.waitFor();await cardTwo.waitFor();assert.equal(await cardTwo.locator('.study-demo-source').count(),0);
 // A material card may also contain a separate draft row; only the card-level badge.
 const cardBadge=cardOne.locator(':scope > .study-demo-source');
 const citation=await sourceCitation(cardBadge,'material-card-source-'+one);
 assert.match(citation,/王老師（2026-12-26）/);assert.match(citation,/測試來源引註/);assert(!citation.includes('LMIT'));
 await cardOne.getByText('教材管理',{exact:true}).click();await cardOne.getByRole('button',{name:'從教材備課',exact:true}).click();await p.waitForFunction(expected=>unit.materialLibraryId===expected,one);
 assert.deepEqual(await p.evaluate(()=>unit.sourceAttribution),metadata);
 // Open the actual teacher classroom's original-material overlay.
 await p.evaluate(()=>{unit.slides=[{title:'課文',lines:[{zh:'我搭公車去圖書館。'}],questions:[],vocab:[]}];drawDeck();showStage('materials');});
 await p.locator('#preview-classroom').click();const deck=p.locator('#classroom-presenter');await deck.waitFor();await deck.locator('[data-class-material]').click();
 const material=deck.locator('.classroom-material-dialog');await material.waitFor();
 assert.equal(await sourceCitation(material.locator('.study-demo-source'),'classroom-material-source-dialog'),citation);
 await material.locator('[data-class-material-close]').click();await deck.locator('[data-class-close]').click();
 // Open the real student-view preview; keep its source independent of mutable card UI.
 await p.evaluate(()=>{unit.study=[{prompt:'你怎麼去？',example:'我搭公車。',media:{enabled:false},stimulus:'我們要去圖書館。',material:{focus:'先想交通方式。',practice:'說說你的方式。',transfer:'換一個地方。'}}];renderItems();showStage('study');});
 await p.locator('#study-learner-preview').click();await p.locator('#study-journey').waitFor();
 assert.equal(await sourceCitation(p.locator('.study-demo-source'),'study-material-source-dialog'),citation);
 await p.locator('#teacher-preview-exit').click();await p.locator('#prep-steps').waitFor({state:'attached'});
 // Test the second material's actual student preview and source-only bad metadata.
 await seed('教材乙',original.two);await p.evaluate(()=>{unit.study=[{prompt:'你要去哪裡？',example:'我去公園。',media:{enabled:false}}];renderItems();showStage('study');});
 await p.locator('#study-learner-preview').click();await p.locator('#teacher-preview-exit').waitFor();assert.equal(await p.locator('.study-demo-source').count(),0);
 assert.equal(await p.evaluate(()=>materialSourceBadge({url:'https://admin:secret@publisher.example.org'},'bad')===null&&materialSourceBadge({url:'https://127.0.0.1'},'bad')===null&&materialSourceBadge({url:'https://publisher.example.org/#access_token=secret'},'bad')===null),true);
 assert.deepEqual(faults,[]);assert.equal(rpc.some(x=>/publish|_snapshot$|_save$|teaching-draft/.test(x.pathname)),false);
 console.log('PASS actual teacher source fields, unsafe URL stripped, local reload/private server draft readback, two material cards no inherited source, full classroom material and self-study preview share exact citation, no deployment or real student writes.');
 await p.close();
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
