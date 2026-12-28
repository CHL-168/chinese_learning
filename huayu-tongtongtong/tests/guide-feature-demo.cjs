const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),site='https://feature-guide.test/',mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp'};
const mapping=[['loop','overview','開啟完整示範總覽','#public-b1-deck'],['split','deck','觀看課堂投影簡報','#classroom-presenter'],['cover','study','體驗完整教材自學','#study-journey'],['tbcl','analysis','查看 TBCL 學習分析','#public-b1-table tbody tr']];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||process.env.HUAYU_TEST_CHROMIUM||undefined,args:['--no-sandbox']});try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const ctx=await b.newContext({viewport}),p=await ctx.newPage(),errors=[],unexpected=[],rpc=[];let allowLogin=true;
  ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));p.on('pageerror',e=>errors.push(e.message));
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST,OPTIONS','access-control-allow-headers':'*'};
  await ctx.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.origin===new URL(site).origin&&q.method()==='GET'){const f=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404});return r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||'application/octet-stream'});}
   if(allowLogin&&u.hostname==='gwfgsooznfdhouzvyjnl.supabase.co'){if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});const op=u.pathname.split('/').pop();rpc.push(op);const args=q.postDataJSON()||{};let json={ok:true,items:[]};
    if(op==='token')json={access_token:'teacher-fixture',user:{id:'00000000-0000-4000-8000-000000000001'}};
    else if(op.endsWith('_dashboard'))json={allowed:true,units:[],links:[],work:[],learners:[]};
    else if(op.endsWith('_history'))json={classes:[],assignments:[],work:[]};
    else if(op.endsWith('_snapshot_list'))json=[];
    else if(op.endsWith('_class_links'))json={ok:true,items:[],links:[]};
    else if(args.p_action&&['save','delete','create','publish'].includes(args.p_action))unexpected.push(op+':'+args.p_action);
    return r.fulfill({headers,json});
   }
   unexpected.push(q.method()+' '+u.href);return r.abort();
  });
  await p.goto(site+'launch.html');await p.locator('#who').fill('teacher@fixture.test');await p.locator('#pass').fill('teacher-fixture');await p.getByRole('button',{name:'登入',exact:true}).click();await p.locator('[data-staff-tab="guide"]').waitFor({state:'attached'});const navToggle=p.locator('#staff-navigation-toggle');if(await navToggle.isVisible()&&await navToggle.getAttribute('aria-expanded')==='false')await navToggle.click();await p.locator('[data-staff-tab="guide"]').waitFor();
  await p.evaluate(()=>{unit.title='未儲存的教師私有草稿';unit.source='僅原工作台可見的測試內容';syncHeader(true)});
  await p.locator('[data-staff-tab="guide"]').click();await p.locator('#guide-page').waitFor();await p.waitForTimeout(250);allowLogin=false;
  const before=await p.evaluate(()=>({unit:JSON.stringify(unit),jwt,stage:teacherStage})),rpcCount=rpc.length;
  for(const [card,feature,label,destination] of mapping){
   await p.locator('[data-guide-card="'+card+'"]').click();const link=p.locator('[data-guide-feature-demo="'+feature+'"]');
   assert.equal(await link.innerText(),label);assert(await link.isVisible());assert.equal(await link.getAttribute('target'),'_blank');assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
   const [pop]=await Promise.all([p.waitForEvent('popup'),link.click()]);await pop.locator(destination).first().waitFor({state:'visible',timeout:25000});
   assert.equal(await pop.evaluate(()=>jwt||''),'');assert.equal(await pop.evaluate(()=>window.opener),null);assert.equal(await pop.evaluate(()=>publicB1Guest.title),'現代社會與科技');assert(!await pop.locator('body').innerText().then(t=>t.includes('未儲存的教師私有草稿')));
   if(feature==='deck')await pop.locator('[data-class-close]').click();
   if(feature==='study')await pop.locator('#teacher-preview-exit').click();
   if(feature==='analysis')await pop.locator('#public-b1-return').click();
   const exit=pop.locator('#public-demo-exit');await exit.waitFor({state:'visible'});assert.equal(await exit.innerText(),'關閉示範，返回原頁');
   await Promise.all([pop.waitForEvent('close'),exit.click()]);assert.deepEqual(await p.evaluate(()=>({unit:JSON.stringify(unit),jwt,stage:teacherStage})),before);
   assert.equal(await p.locator('#guide-page').isVisible(),true);assert.equal(rpc.length,rpcCount);
  }
  // The legacy visitor guide uses the same cards but opens the published
  // modern demonstration rather than its old fallback lesson.
  const guest=await ctx.newPage();await guest.goto(site+'launch.html?legacy-demo=1#guest-demo');await guest.locator('#demo-tab-guide').click();await guest.locator('[data-guide-card="loop"]').click();
  const [pop]=await Promise.all([guest.waitForEvent('popup'),guest.locator('[data-guide-feature-demo="overview"]').click()]);await pop.locator('#public-b1-deck').waitFor();assert.equal(await pop.evaluate(()=>publicB1Guest.title),'現代社會與科技');await Promise.all([pop.waitForEvent('close'),pop.locator('#public-demo-exit').click()]);assert(await guest.locator('#guide-page').isVisible());
  assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);console.log('PASS teacher and visitor feature demo '+viewport.width+'px, 4 concrete destinations, return retains original teacher JWT/stage/unsaved draft, no POST or external requests during feature use.');await ctx.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
