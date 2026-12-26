// Real login entry, local app files + strictly intercepted teacher/student auth.
// No requests leave this browser fixture, and no real account or data is used.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),site='https://login-layout.test/',app=site+'launch.html';
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined;
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const localeTitles={'zh-Hant':'登入與示範',en:'Sign in & demo',vi:'Đăng nhập và trải nghiệm',id:'Masuk & demo',ja:'ログインとデモ'};
const screenshot=process.env.HUAYU_LOGIN_SCREENSHOTS;
async function fixture(browser,size){
 const page=await browser.newPage({viewport:size}),api=[],errors=[],outside=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url());
  if(u.origin===new URL(site).origin){
   assert.equal(q.method(),'GET');const f=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});
   return r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||'application/octet-stream'});
  }
  if(!u.hostname.endsWith('.supabase.co')){outside.push(u.origin);return r.abort();}
  const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  assert.equal(q.method(),'POST');const op=u.pathname.split('/').at(-1),body=q.postDataJSON();api.push({op,body});
  let json;
  if(op==='token'){assert(['teacher@example.test','h123456789abcdef@students.pilot.test'].includes(body.email));assert.equal(body.password,'fixture-pass');json={access_token:'fixture',user:{id:'11111111-1111-4111-8111-111111111111'}};}
  else if(op.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
  else if(op.endsWith('_history'))json={classes:[],assignments:[],work:[]};
  else if(op.endsWith('_course_home'))json={items:[]};
  else if(op.endsWith('_snapshot_list'))json=[];
  else if(op.endsWith('_item_review'))json={ok:true,work:[]};
  else if(op.endsWith('_material_library')||op.endsWith('_prep_drafts'))json={items:[]};
  else if(op.endsWith('_material_packages')||op.endsWith('_material_readiness'))json=[];
  else if(op.endsWith('_course_assignments')||op.endsWith('_class_links')||op.endsWith('_library_archive')){assert(!body?.p_action||body.p_action==='list'||body.p_action==='read');json={items:[],links:[]};}
  else throw Error('Unexpected backend operation in login fixture: '+op);
  return r.fulfill({json,headers:cors});
 });
 return {page,api,errors,outside};
}
async function checkLayout(p,size){
 const g=await p.evaluate(()=>{
  const r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:b.width,height:b.height};};
  const banner=document.querySelector('.demo-entry'),teacher=document.querySelector('.teacher-login-card'),student=document.querySelector('#student-guide'),t=teacher.querySelector('button'),s=student.querySelector('a');
  return {banner:r(banner),teacher:r(teacher),student:r(student),teacherButton:r(t),studentButton:r(s),colors:[getComputedStyle(banner).backgroundColor,getComputedStyle(banner.querySelector('button')).backgroundColor],scroll:document.documentElement.scrollWidth,viewport:innerWidth};
 });
 assert.equal(g.colors[0],'rgb(29, 65, 54)');assert.equal(g.colors[1],'rgb(234, 184, 106)');assert(g.scroll<=g.viewport+1,JSON.stringify(g));
 assert(g.banner.bottom<=g.teacher.y+1);
 if(size.width>760){assert.equal(g.teacher.y,g.student.y);assert(Math.abs(g.teacher.height-g.student.height)<1);assert(Math.abs(g.teacherButton.bottom-g.studentButton.bottom)<1,JSON.stringify(g));assert(Math.abs(g.banner.x-g.teacher.x)<1);assert(Math.abs(g.banner.right-g.student.right)<1);assert(g.student.x>=g.teacher.right);}
 else{assert(g.student.y>=g.teacher.bottom);assert(Math.abs(g.banner.width-g.teacher.width)<1);assert(Math.abs(g.teacher.width-g.student.width)<1);}
 return g;
}
(async()=>{
 const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox']});
 try{
 for(const size of [{width:1440,height:900},{width:820,height:1180},{width:390,height:844}]){
  const {page:p,api,errors,outside}=await fixture(browser,size);await p.goto(app);await p.locator('#form').waitFor();
  assert.equal(await p.locator('#h').innerText(),'登入與示範');assert.equal(await p.locator('.login-intro').innerText(),'建立互動簡報、自學與評量活動。');
  assert.equal(await p.locator('.demo-entry p').innerText(),'免帳號體驗完整簡報、自學與 20 題評量。');assert.equal(await p.locator('#demo-enter-btn').innerText(),'免登入體驗');
  assert.equal(await p.locator('#teacher-login-title').innerText(),'教師登入');assert.equal(await p.locator('#student-guide-title').innerText(),'學生登入');
  assert.equal(await p.locator('.student-intro').innerText(),'使用老師提供的帳號與密碼，進入課程或接續進度。');assert.equal(await p.locator('#student-guide a').innerText(),'學生登入｜我的課程');assert.equal(await p.locator('#student-guide .login-card-footer').innerText(),'找不到連結或帳密，請洽任課老師。');
  assert.doesNotMatch(await p.locator('#app').innerText(),/評審／訪客示範模式|教師帳號登入|我是學生，要從哪裡進|QR Code/);
  assert.equal(await p.locator('#who').getAttribute('type'),'email');assert.equal(await p.locator('#who').getAttribute('autocomplete'),'username');assert.equal(await p.locator('#pass').getAttribute('autocomplete'),'current-password');
  const g=await checkLayout(p,size);if(screenshot)await p.screenshot({path:path.join(screenshot,'after-'+size.width+'.png'),fullPage:true});
  await p.locator('#h').focus();for(const sel of ['#demo-enter-btn','#who','#pass','#form button','#student-guide a']){await p.keyboard.press('Tab');assert(await p.locator(sel).evaluate(e=>e===document.activeElement),'keyboard order '+sel);}
  for(const [code,title] of Object.entries(localeTitles)){
   await p.locator('#aom-interface-language').selectOption(code);await p.waitForFunction(t=>document.querySelector('#h').textContent===t,title);
   const text=await p.locator('.entry-split').innerText();assert(text.length>30);if(code!=='zh-Hant')assert(!/教師登入|學生登入|免帳號體驗完整簡報/u.test(text),code+' new labels translated');
   await checkLayout(p,size);if(screenshot&&code==='en'){await p.locator('#h').focus();await p.screenshot({path:path.join(screenshot,'english-'+size.width+'.png'),fullPage:true});}
  }
  await p.locator('#aom-interface-language').selectOption('en');await p.reload();await p.waitForFunction(()=>document.querySelector('#h').textContent==='Sign in & demo');assert.equal(await p.locator('#aom-interface-language').inputValue(),'en');
  await p.locator('#aom-interface-language').selectOption('zh-Hant');assert.equal(api.length,0);
  // Student navigates through the existing hash route; teacher credentials
  // never appear in the student form, and fixed account suffix is preserved.
  await p.locator('#student-guide a').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>location.hash==='#courses=1'&&document.querySelector('#who')?.type==='text');assert.equal(await p.locator('.entry-split').count(),0);
  await p.locator('#who').fill('h123456789abcdef');await p.locator('#pass').fill('fixture-pass');await p.locator('#pass').press('Enter');await p.locator('#student-course-home').waitFor();
  assert(api.some(x=>x.op.endsWith('_course_home')));assert(api.some(x=>x.op==='token'&&x.body.email==='h123456789abcdef@students.pilot.test'));
  // Fresh page ensures guest and teacher behavior independent of student session.
  await p.close();const guest=await fixture(browser,size);await guest.page.goto(app);await guest.page.locator('#demo-enter-btn').focus();await guest.page.keyboard.press('Enter');await guest.page.locator('#public-b1-deck').waitFor();assert.equal(guest.api.length,0);assert.deepEqual(guest.errors,[]);assert.deepEqual(guest.outside,[]);await guest.page.close();
  const teacher=await fixture(browser,size);await teacher.page.goto(app);await teacher.page.locator('#who').fill('teacher@example.test');await teacher.page.locator('#pass').fill('fixture-pass');await teacher.page.locator('#pass').press('Enter');await teacher.page.locator('#prep-steps').waitFor();assert(teacher.api.some(x=>x.op.endsWith('_dashboard')));assert(teacher.api.some(x=>x.op==='token'&&x.body.email==='teacher@example.test'));assert.deepEqual(teacher.errors,[]);assert.deepEqual(teacher.outside,[]);await teacher.page.close();
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log('PASS login layout',size.width,JSON.stringify({cardHeight:g.teacher.height,buttons:[g.teacherButton.bottom,g.studentButton.bottom],locales:5}));
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
