// True teacher entry: open draft cards, restore retained material without file
// upload, preserve checkmarks, retry failed partition, CAS save the same draft.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const app='https://prep-source.test/',html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../launch.html'),'utf8');
const raw='星期六，小明先到圖書館看書，然後與朋友討論工作。';
const structured='【對話】\n小青：你想去哪裡？\n小明：我想去圖書館。\n\n---\n\n【篇章】\n星期六我們一起看書。';
const sections=[{label:'對話',text:'小青：你想去哪裡？\n小明：我想去圖書館。',pages:[1],why:'原分區'},{label:'篇章',text:'星期六我們一起看書。',pages:[2],why:'原分區'}];
const uid='11111111-1111-4111-8111-111111111111';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
function snap(title,control,source='',imported=null,checked=[]){
 const unit={title,source,sourceChecked:true,tbcl:'3',level:'A2',method:'溝通型',minutes:50,goals:['能詢問地點'],goal:'能詢問地點',slides:[],study:[],exam:[],sourceMeta:[]};
 return {unit,active:'',step:2,goals:unit.goals,planOK:true,controls:{title,source:control,method:unit.method,tbcl:unit.tbcl,minutes:'50'},reviewOrder:[],checked,at:0,imported,fileLabel:'',saved:false};
}
const drafts=new Map([
 [id(1),{title:'保留原文草稿',revision:1,snapshot:snap('保留原文草稿','',raw)}],
 [id(2),{title:'保留OCR草稿',revision:1,snapshot:snap('保留OCR草稿','','',{text:raw,pageTexts:[{n:1,text:raw}],total:1,ocr:1,blanks:[],prepared:null,fileName:'原創.pdf'})}],
 [id(3),{title:'保留原分區草稿',revision:1,snapshot:snap('保留原分區草稿','','',{prepared:{sections,issues:[],done:2},fileName:'原創.pdf'})}],
 [id(4),{title:'正常核對草稿',revision:1,snapshot:snap('正常核對草稿',structured,raw,null,[true,false])}],
 [id(5),{title:'空白草稿',revision:1,snapshot:snap('空白草稿','','',null,[])}]
]);
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[],writes=[],requests=[];p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));let rejectReplacement=false;p.on('dialog',d=>{if(rejectReplacement){rejectReplacement=false;return d.dismiss()}return d.accept()});
 const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
 await p.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url()),op=u.pathname.split('/').pop().replace('huayu_launch_','');
  if(u.href===app)return r.fulfill({body:html,contentType:'text/html'});
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
  if(req.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  const a=req.postDataJSON()||{};requests.push([op,a.p_action]);let json={ok:true};
  if(op==='token')json={access_token:'fixture',user:{id:uid}};
  else if(op==='dashboard')json={allowed:true,units:[],learners:[],links:[],work:[]};
  else if(op==='history')json={classes:[],assignments:[],work:[]};
  else if(op==='material_library')json={items:[]};
  else if(op==='material_packages'||op==='snapshot_list')json=[];
  else if(op==='material_readiness')json=[...drafts].map(([key,d])=>({id:key,groupKey:key,scope:'draft',title:d.title,revision:d.revision,step:d.snapshot.step,slides:0,study:0,exam:0}));
  else if(op==='prep_drafts'){
   if(a.p_action==='list')json={items:[...drafts].map(([key,d])=>({id:key,title:d.title,revision:d.revision,step:d.snapshot.step}))};
   else if(a.p_action==='read'){const d=drafts.get(a.p_id);assert(d);json={id:a.p_id,revision:d.revision,snapshot:d.snapshot};}
   else if(a.p_action==='save'){const d=drafts.get(a.p_id);assert(d,'must never create duplicate draft');assert.equal(a.p_revision,d.revision);d.snapshot=structuredClone(a.p_data);d.revision++;writes.push(a.p_id);json={id:a.p_id,revision:d.revision};}
   else throw Error('Unexpected draft action '+a.p_action);
  }else if(op==='library_archive')json={items:[],ids:[]};
  else if(op==='class_links')json={links:[]};
  else if(op==='rate_status')json={teacher:0,teacher_limit:500,site:0,site_limit:3000};
  else if(op.includes('huayu-')||op==='save')throw Error('No AI or approved write: '+op);
  return r.fulfill({headers:cors,json});
 });
 await p.goto(app);await p.locator('#who').fill('teacher@example.test');await p.locator('#pass').fill('fixture');await p.locator('#form button').click();await p.locator('#prep-steps').waitFor();
 async function open(n){
  await p.locator('#prep-material-library').click();
  const card=p.locator('[data-material-outcomes]').filter({has:p.locator('h3',{hasText:drafts.get(id(n)).title})});
  await card.locator('summary').first().click();await card.getByRole('button',{name:'繼續備課'}).click();
  await p.waitForFunction(key=>durablePrep?.id===key,id(n));await p.locator('#prep-step-1').waitFor({state:'visible'});
 }
 async function view(expected,checks){
  assert.equal(await p.locator('#source').inputValue(),expected);
  assert.deepEqual(await p.evaluate(()=>sourceReview.checked),checks);
  assert.equal(await p.locator('#material-upload-entry').isVisible(),false);
  assert.equal(await p.locator('#material-replace-file').isVisible(),true);
  assert.match(await p.locator('#material-loaded-note').innerText(),/不必重新上傳/);
  assert.equal(await p.evaluate(()=>planOK),false);
 }
 await open(1);await view(raw,[false]);assert.match(await p.locator('.material-content-card').innerText(),/星期六/);
 // Explicit replacement control exposes file picker, cancel keeps original.
 await p.locator('#material-replace-file').click();assert(await p.locator('#upload').isVisible());
 rejectReplacement=true;await p.locator('#upload').setInputFiles({name:'不應取代.txt',mimeType:'text/plain',buffer:Buffer.from('不應取代原教材。')});
 await p.waitForFunction(()=>!document.querySelector('#upload').value);await view(raw,[false]);
 await p.locator('#prep-save-leave').click();await p.waitForFunction(()=>durablePrep?.revision===2);assert.deepEqual(writes,[id(1)]);assert.equal(drafts.get(id(1)).snapshot.controls.source,raw);
 await open(2);await view(raw,[false]);assert(await p.getByRole('button',{name:'繼續分析已辨識文字'}).isVisible());
 await open(3);await view(structured,[false,false]);assert.deepEqual(await p.evaluate(()=>unit.sourceMeta.map(x=>x.label)),['對話','篇章']);
 await open(4);await view(structured,[true,false]);assert.equal(await p.locator('[data-review-state=complete]').count(),1);
 await open(5);assert(await p.locator('#upload').isVisible());assert.match(await p.locator('#material-loaded-note').innerText(),/沒有已儲存/);assert.equal(await p.locator('.material-card-nav').count(),0);
 // Fail exactly after local TXT decoding, before partition/newSource; no live AI.
 await p.evaluate(()=>{window.originalOCR=analyzeOCR;window.originalNames=addAiMaterialNames;analyzeOCR=async()=>{throw Error('測試：分區中斷')};});
 await p.locator('#upload').setInputFiles({name:'原創暫存.txt',mimeType:'text/plain',buffer:Buffer.from(raw)});
 await p.waitForFunction(()=>!busy&&!materialPending&&$('source').value.includes('星期六'));await view(raw,[false]);assert.equal(await p.evaluate(()=>durablePrep.id),id(5));
 await p.locator('#prep-save-leave').click();await p.waitForFunction(()=>durablePrep?.revision===2);assert.equal(drafts.get(id(5)).snapshot.controls.source,raw);assert.equal(drafts.get(id(5)).snapshot.imported.text,raw);
 await open(5);
 // Retry the already retained original via the real button, not file upload.
 await p.evaluate(()=>{analyzeOCR=async pages=>({sections:[{label:'篇章',text:pages[0].text,pages:[1],why:'mock validated'}],issues:[],removedItems:[],done:1,retries:0});addAiMaterialNames=async()=>{};});
 await p.getByRole('button',{name:'繼續分析已辨識文字'}).click();await p.waitForFunction(()=>!busy&&$('source').value.startsWith('【篇章】'));
 await view('【篇章】\n'+raw,[false]);assert.equal(await p.evaluate(()=>durablePrep.id),id(5));
 await p.locator('#prep-save-leave').click();await p.waitForFunction(()=>durablePrep?.revision===3);
 assert.deepEqual(writes,[id(1),id(5),id(5)]);assert.equal(drafts.size,5);assert.deepEqual(errors,[]);
 assert(!requests.some(([op])=>op.includes('huayu-')||op==='save'));console.log('PASS teacher draft-card entry: stale source controls, OCR-only, prepared-only and existing partial checkmarks, empty draft, cancel replace, OCR partition interruption, retry retained text, same private CAS twice, zero AI/release writes.');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
