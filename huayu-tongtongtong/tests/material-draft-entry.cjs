// Teacher's real material-readiness card path at desktop/mobile. No AI,
// approved release, draft edits or backend writes. Multiple drafts retain IDs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const app='https://material-draft-entry.test/',html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../launch.html'),'utf8');
const id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const mat=id(10),emptyMat=id(11),d1=id(1),d2=id(2),d3=id(3),v1=id(20),v2=id(21);
const source1='第一份未核對教材：小青要去圖書館。',source2='第二份教材：我們先在學校集合，再一起去市場。',source3='獨立草稿：小林週末想去公園。';
const materials=[{id:mat,title:'同教材的多份草稿'},{id:emptyMat,title:'只有已核准成果'}];
const readiness=[
 {id:v1,groupKey:mat,scope:'unit',title:'已核准原課程',level:'A2',slides:3,study:2,exam:2,changed:'2026-12-27T00:00:00Z'},
 {id:d1,groupKey:mat,scope:'draft',title:'第一份教材草稿',step:1,revision:2,slides:0,study:0,exam:0,changed:'2026-12-27T00:10:00Z'},
 {id:d2,groupKey:mat,scope:'draft',title:'第二份教材草稿',step:3,revision:7,slides:0,study:0,exam:0,changed:'2026-12-27T00:12:00Z'},
 {id:d3,groupKey:d3,scope:'draft',title:'獨立草稿',step:1,revision:1,slides:0,study:0,exam:0},
 {id:v2,groupKey:emptyMat,scope:'unit',title:'另一已核准課程',level:'B1',slides:4,study:3,exam:2}
];
function snapshot(title,source,step,checked){
 const goals=['能說明行程'];
 return {unit:{title,source,sourceChecked:checked,tbcl:'3',level:'A2',method:'溝通型',minutes:50,goals,goal:goals[0],slides:[],study:[],exam:[]},active:'',step,goals,planOK:checked,controls:{title,source,method:'溝通型',tbcl:'3',minutes:'50'},reviewOrder:[],checked:[checked],at:0,imported:null,fileLabel:'',saved:false};
}
const drafts=new Map([[d1,{id:d1,revision:2,snapshot:snapshot('第一份教材草稿',source1,1,false)}],[d2,{id:d2,revision:7,snapshot:snapshot('第二份教材草稿',source2,3,true)}],[d3,{id:d3,revision:1,snapshot:snapshot('獨立草稿',source3,1,false)}]]);
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const p=await b.newPage({viewport}),errors=[],reads=[],writes=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(10000);
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
  await p.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url()),op=u.pathname.split('/').pop().replace('huayu_launch_','');
   if(u.href===app)return r.fulfill({body:html,contentType:'text/html'});
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
   if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   const a=req.postDataJSON()||{};let json={ok:true};
   if(op==='token')json={access_token:'fixture',user:{id:id(99)}};
   else if(op==='dashboard')json={allowed:true,units:[{id:v1,title:'已核准原課程'},{id:v2,title:'另一已核准課程'}],learners:[],links:[],work:[]};
   else if(op==='history')json={classes:[],assignments:[],work:[]};
   else if(op==='material_library'&&a.p_action==='list')json={items:materials};
   else if(op==='material_packages'||op==='snapshot_list')json=[];
   else if(op==='material_readiness')json=readiness;
   else if(op==='prep_drafts'&&a.p_action==='list')json={items:readiness.filter(r=>r.scope==='draft')};
   else if(op==='prep_drafts'&&a.p_action==='read'){reads.push(a.p_id);json=drafts.get(a.p_id);assert(json);}
   else if(op==='library_archive')json={items:[],ids:[]};
   else if(op==='class_links')json={links:[]};
   else if(op==='rate_status')json={teacher:0,teacher_limit:500,site:0,site_limit:3000};
   else if(op==='save'||a.p_action==='save'||a.p_action==='discard'||op.includes('huayu-')){writes.push([op,a.p_action]);throw Error('Unexpected write or AI');}
   return r.fulfill({headers,json});
  });
  await p.goto(app);await p.locator('#who').fill('teacher@example.test');await p.locator('#pass').fill('fixture');await p.locator('#form button').click();await p.locator('#prep-steps').waitFor();
  const card=name=>p.locator('[data-material-outcomes]').filter({has:p.getByRole('heading',{name,exact:true})});
  const openLibrary=async()=>{await p.locator('#prep-material-library').click();await card('同教材的多份草稿').waitFor();};
  await openLibrary();
  const together=card('同教材的多份草稿'),onlyApproved=card('只有已核准成果'),standalone=card('獨立草稿');
  assert.equal(await together.locator('[data-prep-draft-resume]').count(),2);
  assert.equal(await standalone.locator('[data-prep-draft-resume]').count(),1);
  assert.equal(await onlyApproved.locator('.material-drafts-panel').count(),0);
  assert(await together.getByRole('button',{name:'立即投影'}).isVisible());assert.match(await together.locator('.material-drafts-panel').innerText(),/不影響已核准/);
  for(const row of await p.locator('[data-prep-draft-row]').all()){
   const resume=row.locator('[data-prep-draft-resume]');assert(await resume.isVisible());assert((await resume.boundingBox()).height>=44);
   assert.equal(await resume.evaluate(e=>!!e.closest('details:not([open])')),false,'resume is never hidden in closed details');
   assert.equal(await row.getByRole('button',{name:'捨棄草稿'}).isVisible(),false);
  }
  assert.equal(await together.locator('.material-drafts-panel').evaluate(e=>!!(e.compareDocumentPosition(e.parentElement.querySelector('.material-outcome-grid'))&Node.DOCUMENT_POSITION_FOLLOWING)),true);
  const layout=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,buttons:[...document.querySelectorAll('[data-prep-draft-resume]')].map(e=>e.getBoundingClientRect().toJSON())}));assert(layout.overflow<=1,JSON.stringify(layout));assert(layout.buttons.every(r=>r.left>=0&&r.right<=viewport.width+1));
  const first=together.locator('[data-prep-draft-row]').filter({hasText:'第一份教材草稿'});assert.match(await first.innerText(),/草稿 1｜第一份教材草稿/);
  const second=together.locator('[data-prep-draft-row]').filter({hasText:'第二份教材草稿'});assert.match(await second.innerText(),/草稿 2｜第二份教材草稿/);
  if(viewport.width===1440){
   await p.locator('#aom-interface-language').selectOption('en');
   await first.getByRole('button',{name:'Continue reviewing material',exact:true}).waitFor();
   await second.getByRole('button',{name:'Continue planning',exact:true}).waitFor();
   await p.locator('#aom-interface-language').selectOption('zh-Hant');
   await first.getByRole('button',{name:'繼續核對教材',exact:true}).waitFor();
  }
  // Secondary management is still available but does not enclose primary action.
  await first.getByText('草稿管理',{exact:true}).click();assert(await first.getByRole('button',{name:'捨棄草稿'}).isVisible());await first.getByText('草稿管理',{exact:true}).click();
  if(process.env.HUAYU_DRAFT_SHOTS)await p.screenshot({path:path.join(process.env.HUAYU_DRAFT_SHOTS,'draft-entry-'+viewport.width+'.png')});
  await first.getByRole('button',{name:'繼續核對教材',exact:true}).click();await p.waitForFunction(key=>durablePrep?.id===key,d1);await p.locator('#prep-step-1').waitFor({state:'visible'});
  assert.equal(await p.locator('#source').inputValue(),source1);assert.equal(await p.evaluate(()=>durablePrep.revision),2);
  await openLibrary();await second.getByRole('button',{name:'繼續備課',exact:true}).click();await p.waitForFunction(key=>durablePrep?.id===key,d2);await p.locator('#prep-step-3').waitFor({state:'visible'});
  assert.equal(await p.locator('#source').inputValue(),source2);assert.equal(await p.evaluate(()=>durablePrep.revision),7);
  await openLibrary();await standalone.getByRole('button',{name:'繼續核對教材',exact:true}).click();await p.waitForFunction(key=>durablePrep?.id===key,d3);await p.locator('#prep-step-1').waitFor({state:'visible'});
  assert.equal(await p.locator('#source').inputValue(),source3);assert.deepEqual(reads,[d1,d2,d3]);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  console.log('PASS visible draft actions '+viewport.width+'px: 2 drafts on approved card, 1 separate draft, no empty panel, primary actions uncollapsed, secondary management available, exact read IDs/revisions and resumed steps, no writes.');await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
