// Run: node --test huayu-tongtongtong/site-ui-language.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'site-ui-language.js'),'utf8');
const expected={'zh-Hant':'登入',en:'Sign in',vi:'Đăng nhập',id:'Masuk',ja:'ログイン'};
const dict=JSON.parse(source.match(/const messages = ([\s\S]*?);\n  const supported/)[1]);
test('locale switches localize only marked text; persist, reload and ignore unknown languages',()=>{
 let storage=null,listener,observe;
 const node=(key,text)=>({dataset:key?{uiKey:key}:{},textContent:text,childElementCount:0,lang:'',querySelectorAll:()=>[],matches:()=>Boolean(key),nodeType:1});
 const login=node('login','登入'), word=node(null,'臺灣'), option=node(null,'下一題'), stem=node(null,'請確認'), protectedNode=node('teacher','教學內容');protectedNode.childElementCount=1;
 const controls=['myCourses','learnMode','practiceMode','confirmNext','confirmSubmit','forwardOnly','resumeAssessment'].map(k=>node(k,k));
 const nodes=[login,word,option,stem,protectedNode,...controls], picker={value:'',addEventListener:(_,callback)=>listener=callback};
 const doc={readyState:'complete',querySelectorAll:()=>nodes.filter(n=>n.dataset.uiKey),getElementById:id=>id==='aom-interface-language'?picker:id==='app'?{}:null};
 const window={localStorage:{getItem:()=>storage,setItem:(_,v)=>storage=v}};
 const MutationObserver=function(cb){observe=cb;this.observe=()=>{}};
 const run=()=>vm.runInNewContext(source,{document:doc,window,MutationObserver});
 run();
 for(const [lang,label] of Object.entries(expected)){
  picker.value=lang;listener();
  assert.equal(login.textContent,label);assert.equal(login.lang,lang);assert.equal(storage,lang);
  assert.equal(word.textContent,'臺灣');assert.equal(option.textContent,'下一題');assert.equal(stem.textContent,'請確認');assert.equal(protectedNode.textContent,'教學內容');
  for(const control of controls)assert.equal(control.textContent,dict[lang][control.dataset.uiKey]);
 }
 run();assert.equal(picker.value,'ja');
 const added=node('nextQuestion','下一題'),unmarked=node(null,'下一題');observe([{addedNodes:[added,unmarked]}]);assert.equal(added.textContent,'次の問題');assert.equal(unmarked.textContent,'下一題');
 picker.value='xx';listener();assert.equal(storage,'ja');
});
test('all language dictionaries cover every static marked label',()=>{
 for(const file of ['about.html','launch.html']){
  const html=fs.readFileSync(path.join(__dirname,file),'utf8');
  for(const m of html.matchAll(/data-ui-key="([^"]+)"/g))for(const messages of Object.values(dict))assert.equal(typeof messages[m[1]],'string',file+': '+m[1]);
 }
});

test('actual launch login, teacher controls and learner course home preserve behavior across all five locales', {timeout:90000}, async()=>{
 const {chromium}=require('playwright');
 const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox']});
 const app='https://locale-fixture.test/launch.html';
 const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
 const row={link:id(1),unit:id(2),classId:id(3),classLabel:'甲班',seat:'7',materialId:id(4),materialTitle:'下一題',title:'下一題',order:'2026-12-01',kind:'study',progress:'ongoing',attempts:3,completedAttempts:1};
 const expectedTeacher=['學生自學','Self-study','Tự học','Belajar mandiri','自習'];
 const expectedLearner=['接續活動','Resume activity','Tiếp tục hoạt động','Lanjutkan aktivitas','活動を再開'];
 const expectedStatus=['未完成：下一題','Not completed: 下一題','Chưa hoàn thành: 下一題','Belum selesai: 下一題','未完了：下一題'];
 const locales=Object.keys(expected);
 try {
  for(const mode of ['teacher','learner']){
   const page=await browser.newPage({viewport:{width:mode==='teacher'?1280:390,height:844}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin===new URL(app).origin){
     if(u.pathname==='/launch.html')return route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(__dirname,'launch.html'))});
     if(['/site-ui-language.js','/course-home.js','/course-home.css','/vendor/pinyin-pro-3.29.5.js','/data/tbcl-2026-index.json'].includes(u.pathname))return route.fulfill({contentType:u.pathname.endsWith('.js')?'application/javascript':u.pathname.endsWith('.css')?'text/css':'application/json',body:fs.readFileSync(path.join(__dirname,u.pathname.slice(1)))});
     return route.abort();
    }
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
    if(req.method()==='OPTIONS')return route.fulfill({headers,status:204});
    if(!u.hostname.endsWith('.supabase.co'))return route.abort();
    const op=u.pathname.split('/').at(-1);let json={ok:true,items:[]};
    if(op==='token')json={access_token:'fixture',user:{id:id(8)}};
    if(op.endsWith('_course_home'))json={items:[row]};
    if(op.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
    if(op.endsWith('_history'))json={classes:[],assignments:[],work:[]};
    if(op.endsWith('_snapshot_list'))json=[];
    return route.fulfill({headers,json});
   });
   await page.goto(app+(mode==='learner'?'#courses=1':''));
   // The exact fixed-account instruction and all landing-page guides must
   // localize before signing in. Learning strings remain untouched.
   const introKey=mode==='learner'?'studentLoginIntro':'loginLandingIntro';
   for(const locale of locales){
    await page.locator('#aom-interface-language').selectOption(locale);
    assert.equal(await page.locator('[data-ui-key="'+introKey+'"]').textContent(),dict[locale][introKey]);
    if(mode==='teacher')for(const k of ['loginLandingTitle','loginDemoIntro','loginDemoCTA','loginStudentIntro','loginStudentCTA','loginStudentHelp'])assert.equal(await page.locator('[data-ui-key="'+k+'"]').textContent(),dict[locale][k]);
   }
   await page.locator('#aom-interface-language').selectOption('zh-Hant');
   await page.locator('#who').fill(mode==='teacher'?'fixture@example.test':'h000000000000001');
   await page.locator('#pass').fill('fixture');
   await page.locator('#form button').click();
   const control=page.locator(mode==='teacher'?'[data-staff-tab="study"]':'#student-course-home [data-course-link]').first();
   await control.waitFor({state:'visible'});
   if(mode==='teacher'){
    await page.locator('#source').evaluate(n=>{n.value='下一題';n.dispatchEvent(new Event('input',{bubbles:true}))});
    await control.click();await page.waitForFunction(()=>!document.querySelector('#study').hidden);
    await page.locator('#brand-home').click();await page.waitForFunction(()=>!document.querySelector('#prepare').hidden&&!document.querySelector('#prep-step-1').hidden);
    assert.equal(await page.locator('#source').inputValue(),'下一題');assert(await page.evaluate(()=>Boolean(jwt)));
    assert.equal(await page.locator('.staff-banner [data-guide-help]').count(),0);await page.locator('[data-staff-tab="guide"]').click();await page.locator('#guide-page').waitFor();
    assert.equal(await page.locator('[data-guide-view="idea"]').getAttribute('aria-pressed'),'true');
    await page.locator('[data-staff-tab="study"]').click();await page.locator('#study [data-guide-help]').click();
    assert.equal(await page.locator('[data-guide-view="howto"]').getAttribute('aria-pressed'),'true');
    await page.locator('#brand-home').click();await page.locator('#prepare').waitFor({state:'visible'});
   }else{
    await page.locator('#brand-home').click();assert(await page.locator('#student-course-home').isVisible());assert(await page.evaluate(()=>Boolean(jwt)));
    await page.evaluate(()=>{view('閱讀文本','<p>學習內容</p>','student-study');courseHomeBack()});
    await page.locator('#brand-home').click();await page.locator('#student-course-home').waitFor();
    assert(await page.evaluate(()=>Boolean(jwt)));
    await page.evaluate(()=>view('考試中','<p>題目</p>','exam'));
    await page.locator('#brand-home').click();assert.equal(await page.locator('#h').textContent(),'考試中');
    await page.evaluate(()=>openCourseHome());await page.locator('#student-course-home').waitFor();
   }
   for(let i=0;i<locales.length;i++){
    await page.locator('#aom-interface-language').selectOption(locales[i]);
    assert.equal(await control.textContent(),mode==='teacher'?expectedTeacher[i]:expectedLearner[i]);
    assert.equal(await page.evaluate(()=>localStorage.getItem('aom-interface-language-v1')),locales[i]);
    if(mode==='teacher'){
     assert.equal(await page.locator('[data-staff-tab="guide"]').textContent(),locales[i]==='en'?'Design and user guide':dict[locales[i]].guideDesignHelp);
     assert.equal(await page.locator('#study [data-guide-help]').textContent(),dict[locales[i]].guideHelp);
     assert(await page.locator('[data-staff-tab="guide"]').evaluate(e=>{const a=e.getBoundingClientRect(),b=e.closest('.staff-main-tabs').getBoundingClientRect();return a.right<=b.right+1&&a.left>=b.left-1&&a.top>=b.top-1&&a.bottom<=b.bottom+1}));
    }
    if(mode==='learner'){
     assert.equal(await page.locator('.course-home-unit h3').textContent(),['第 1／1 單元：下一題','Unit 1/1: 下一題','Bài 1/1: 下一題','Unit 1/1: 下一題','単元 1/1：下一題'][i]);
     assert.equal(await control.getAttribute('data-course-link'),row.link);
    }else assert.equal(await page.locator('#source').inputValue(),'下一題');
    await page.evaluate(()=>typeof window.status==='function'?window.status('未完成：下一題','error'):document.querySelector('#note').textContent='未完成：下一題');
    await page.waitForFunction(v=>document.querySelector('#note').textContent===v,expectedStatus[i]);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
   }
   if(mode==='teacher'){
    await page.setViewportSize({width:390,height:844});
    for(const locale of locales){
     await page.locator('#aom-interface-language').selectOption(locale);
     assert.equal(await page.locator('[data-staff-tab="guide"]').textContent(),locale==='en'?'Design and user guide':dict[locale].guideDesignHelp);
     assert(await page.locator('[data-staff-tab="guide"]').evaluate(e=>{
      const a=e.getBoundingClientRect(),b=e.closest('.staff-main-tabs').getBoundingClientRect(),header=document.querySelector('.staff-banner').getBoundingClientRect();
      return a.right<=b.right+1&&a.left>=b.left-1&&a.top>=b.top-1&&a.bottom<=b.bottom+1&&header.bottom<=a.top+1;
     }));
    }
   }
   await page.reload();assert.equal(await page.locator('#aom-interface-language').inputValue(),'ja');
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
});
