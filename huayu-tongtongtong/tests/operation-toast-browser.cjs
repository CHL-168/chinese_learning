/* Candidate only: all application and Supabase traffic is intercepted. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../launch.html'),'utf8');
const app='https://operation-feedback.test/';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
const viewports=[{width:1366,height:768},{width:768,height:1024},{width:390,height:844}];
async function waitState(page,kind,visible=true){
 await page.waitForFunction(({kind,visible})=>{
  const toast=document.getElementById('operation-toast');
  return toast?.dataset.kind===kind&&toast.dataset.visible===String(visible);
 },{kind,visible});
}
async function run(browser,viewport){
 const context=await browser.newContext({viewport,serviceWorkers:'block'});
 const page=await context.newPage(),errors=[],writes=[];
 let release,gate=new Promise(r=>{release=r});
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.href===app)return route.fulfill({body:html,contentType:'text/html; charset=UTF-8'});
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(route,app))return;
  if(url.origin===new URL(app).origin)return route.fulfill({body:'',contentType:'application/javascript'});
  if(!url.hostname.endsWith('.supabase.co'))return route.abort();
  if(request.method()==='OPTIONS')return route.fulfill({headers:cors,status:204});
  let data={ok:true,items:[]},name=url.pathname.split('/').at(-1);
  if(name==='token')data={access_token:'fixture',user:{id:'00000000-0000-4000-8000-000000000001'}};
  if(name==='huayu_launch_dashboard')data={allowed:true,units:[],links:[],work:[],learners:[]};
  if(name==='huayu_launch_history'){
   if(request.postDataJSON().p_action==='create'){
    writes.push(request.postDataJSON());
    if(writes.length===1){await gate;return route.fulfill({headers:cors,status:503,json:{error:'測試連線暫時失效'}});}
    data={id:'00000000-0000-4000-8000-000000000002'};
   }else data={classes:writes.length===2?[{id:'00000000-0000-4000-8000-000000000002',label:'測試班'}]:[],assignments:[],work:[]};
  }
  return route.fulfill({headers:cors,json:data});
 });
 try{
  await page.goto(app+'#prepare');
  await page.locator('#who').fill('fixture@example.test');
  await page.locator('#pass').fill('fixture-only');
  await page.locator('#form button').click();
  await page.locator('#prep-accounts').click();
  const name=page.getByLabel('班級名稱',{exact:true}),create=page.getByRole('button',{name:'建立班級',exact:true});
  await name.fill('測試班');
  await create.click();
  await waitState(page,'progress');
  assert.equal(await create.getAttribute('aria-busy'),'true');
  const hintId=(await create.getAttribute('aria-describedby')).split(' ').at(-1);
  assert.match(await page.locator('#'+hintId).innerText(),/處理中.*正在建立班級/);
  assert.equal(await page.locator('#operation-toast').evaluate(e=>getComputedStyle(e).position),'fixed');
  const rects=await page.evaluate(({id})=>{
   const t=document.getElementById('operation-toast').getBoundingClientRect();
   const b=document.getElementById(id).previousElementSibling.getBoundingClientRect();
   return {fits:t.left>=0&&t.right<=innerWidth+.5&&t.top>=0&&t.bottom<=innerHeight+.5,overlap:t.x<b.right&&t.right>b.x&&t.y<b.bottom&&t.bottom>b.y};
  },{id:hintId});
  assert.ok(rects.fits,'floating toast clipped at '+JSON.stringify(viewport));
  assert.ok(!rects.overlap,'toast obscures waiting button '+JSON.stringify(viewport));
  release();
  await waitState(page,'error');
  assert.match(await page.locator('#note').innerText(),/未完成：測試連線暫時失效/);
  const locs=['en','vi','id','ja','zh-Hant'];
  const prefixes=['Not completed:','Chưa hoàn thành:','Belum selesai:','未完了：','未完成：'];
  for(let n=0;n<locs.length;n++){
   await page.locator('#aom-interface-language').selectOption(locs[n]);
   assert.ok((await page.locator('#note').innerText()).startsWith(prefixes[n]));
   assert.match(await page.locator('#note').innerText(),/測試連線暫時失效/);
   assert.equal(await page.locator('#history-classes input[type=text]').first().inputValue(),'測試班');
  }
  await page.waitForFunction(()=>!document.querySelector('button[aria-busy=true]'));
  assert.equal(await create.getAttribute('aria-busy'),null);
  assert.equal(await name.inputValue(),'測試班');
  assert.equal(await page.locator('#'+hintId).getAttribute('data-kind'),'error');
  await page.waitForTimeout(4300);
  assert.equal(await page.locator('#operation-toast').getAttribute('data-visible'),'true','failure persists past success timeout');
  await page.getByRole('button',{name:'關閉操作訊息'}).click();
  assert.equal(await page.locator('#operation-toast').getAttribute('data-visible'),'false');
  assert.equal(await create.evaluate(b=>document.activeElement===b),true,'dismiss restores operation focus');
  await create.click();
  await waitState(page,'success');
  assert.match(await page.locator('#note').innerText(),/已建立/);
  assert.equal(writes.length,2);
  // The optional legacy roster lookup intentionally has no route fixture.
  // Its async failure belongs to that panel and must not overwrite the
  // completed class creation or enable legacy cross-class issuance.
  await page.waitForFunction(()=>document.querySelector('#seat-roster-note')?.textContent.includes('暫時無法讀取本班座號'));
  assert.match(await page.locator('#seat-roster-note').textContent(),/未開放跨班選擇/);
  assert.equal(await page.locator('#seat-reissue-btn').isDisabled(),true);
  assert.match(await page.locator('#note').innerText(),/已建立/);
  await waitState(page,'success',false);
  // Dialog status appears in the modal top layer then returns when the dialog is removed.
  await page.evaluate(()=>{const d=document.createElement('dialog');d.id='toast-fixture-dialog';document.body.append(d);d.showModal();status('未完成：測試對話框','error');});
  await waitState(page,'error');
  assert.equal(await page.locator('#operation-toast').evaluate(e=>e.parentElement.id),'toast-fixture-dialog');
  await page.evaluate(()=>document.getElementById('toast-fixture-dialog').remove());
  await page.waitForFunction(()=>document.getElementById('operation-toast')?.parentElement===document.body);
  // A hidden toast is also recovered following removal of a dialog, keeping #note for legacy checks.
  await page.evaluate(()=>{const d=document.createElement('dialog');d.id='toast-fixture-dialog';document.body.append(d);d.showModal();status('暫時停用','info');document.getElementById('operation-toast-close').click();d.remove();});
  await page.waitForFunction(()=>document.getElementById('note')?.parentElement.parentElement===document.body);
  await page.evaluate(()=>status('已儲存私人草稿，未核准、未發放。'));
  await waitState(page,'success');
  await page.evaluate(()=>status('第 2 題尚未完成。'));
  await waitState(page,'error');
  // Neutral teaching controls, genuinely warning-colored feedback.
  await page.evaluate(()=>{const el=document.createElement('section');el.className='goal-block';el.id='toast-neutral-fixture';document.querySelector('#app').append(el);});
  assert.equal(await page.locator('#toast-neutral-fixture').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
  await page.evaluate(()=>status('請先核對教材。'));
  await waitState(page,'warning');
  assert.equal(await page.locator('#operation-toast').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 244, 220)');
  assert.deepEqual(errors,[]);
  console.log('PASS',JSON.stringify(viewport),'teacher operation, pending spinner/local status, error retention, close/focus, success timeout, modal recovery, neutral panels');
 }finally{release();await context.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||undefined,args:['--no-sandbox']});
 try{for(const v of viewports)await run(browser,v);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
