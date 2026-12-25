const {advanceTo,goHome}=require('./fixture-study-screens.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const main='https://chl-168.github.io/chinese_learning/huayu-tongtongtong/launch.html', html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8');
const fixture=process.env.WEEKEND_FIXTURE;
const lines=fixture?fs.readFileSync(fixture,'utf8').split('\n').slice(5,18).map(row=>{const [sp,...zh]=row.split('：');return {sp:sp.replace(/\s/gu,''),zh:zh.join('：')};}):[
{sp:'阿禾',zh:'你週末打算去哪裡？'},{sp:'小青',zh:'我想跟朋友去爬山。'},{sp:'阿禾',zh:'你們要搭車還是開車？'},
{sp:'小青',zh:'我們想開車，可以到山上拍照。'},{sp:'阿禾',zh:'下雨時可以去圖書館或者在家看看書。'},
{sp:'小青',zh:'好啊，星期天再見！'},{sp:'阿禾',zh:'再見！'}];
assert.ok(lines.every(x=>x.sp&&x.zh));
const wav=Buffer.alloc(6444,128);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
const sample='data:audio/wav;base64,'+wav.toString('base64'), clipKey='c'.repeat(64);
lines[0].playlist=[clipKey];lines[1].voice=sample;
const vocab=[{w:'爬山',py:'pá shān',tr:'go hiking'},{w:'拍照',py:'pāi zhào',tr:'take pictures'},{w:'搭',py:'dā',tr:'take'},{w:'或者',py:'huòzhě',tr:'or'}];
const kind='study', items=[{prompt:'她怎麼去？',stimulus:lines[3].zh,options:['開車','走路'],example:'他們打算開車。'},{prompt:'你要搭車還是開車？',example:'我想搭車。'}];
const weekend={kind,title:'週末計畫',level:'A2',goals:['約同伴並選擇交通方式'],reader:{lines,vocab,grammar:['或者／還是','不但……而且……']},items};
const passage=['圖書館從星期一開始延長開放時間。','一樓的閱讀室會開到晚上九點。','如果想借書，請帶學生證到服務台。'].map(zh=>({sp:'',zh}));
const article={kind,title:'圖書館公告',level:'B1',goals:['讀懂公告並說明下一步'],reader:{lines:passage,vocab:[],grammar:[]},items:[{prompt:'借書要帶什麼？',example:'要帶學生證。'}]};
const who='00000000-0000-4000-8000-000000000001',attempt='00000000-0000-4000-8000-000000000002';
const jwt='eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({sub:who})).toString('base64url')+'.synthetic';
const studyKey='a'.repeat(64),articleKey='b'.repeat(64),headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST,OPTIONS','access-control-allow-headers':'*'};
const errors=[],ai=[],writes=[];let draft={ok:true,work_id:attempt,rev:0,cursor:0,answers:{},done:false};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
async function make(width){const p=await b.newPage({viewport:{width,height:820}});p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.href===main)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(u.hostname!=='gwfgsooznfdhouzvyjnl.supabase.co')return r.fulfill({status:404,body:''});
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
  const f=q.postDataJSON()||{},op=u.pathname.split('/').pop(),keys=f.p_token===articleKey?article:weekend;let j;
  if(u.pathname.includes('/functions/')){ai.push(op);return r.fulfill({status:500,headers,json:{error:'AI forbidden in learner harness'}});}
  if(op==='token')j={access_token:jwt,user:{id:who}};
  else if(op.endsWith('_dashboard'))j={allowed:true,units:[],links:[],work:[],learners:[]};
  else if(op.endsWith('_history'))j={classes:[],assignments:[],work:[]};
  else if(op.endsWith('_snapshot_list'))j=[];
  else if(op==='huayu_launch_open')j=keys;
  else if(op==='huayu_launch_attempts'){const row={id:attempt,number:1,done:false,step:draft.cursor+1};j={ok:true,current:row,attempts:[row],maximum:12};}
  else if(op==='huayu_launch_study_resume'){if(f.p_action==='save'){assert.equal(f.p_rev,draft.rev);draft={ok:true,work_id:attempt,rev:draft.rev+1,cursor:f.p_cursor,answers:f.p_answers,done:false};writes.push(f.p_action);}j=draft;}
  else if(op==='huayu_launch_item_review'){if(f.p_action!=='student_state')writes.push(f.p_action);j={ok:true,work_id:attempt,items:[]};}
  else if(op==='huayu_launch_study_audio_asset'){assert.equal(f.p_action,'read');assert.equal(f.p_token,studyKey);assert.equal(f.p_key,clipKey);j={ok:true,audio:sample};}
  else if(op==='huayu_launch_study_media')j={ok:true,configured:true,enabled:false,options:keys.items[f.p_index]?.options||[]};
  else if(op==='huayu_launch_attempt_progress')j={ok:true,done:false,step:draft.cursor+1};
  else j={ok:true,items:[]};
  return r.fulfill({headers,json:j});
 });return p;}
 async function sign(p,k){await p.locator('#who').fill(k?'h000000000000001':'teacher@fixture.test');await p.locator('#pass').fill('fixture-password');await p.getByRole('button',{name:'登入',exact:true}).click();}
 async function login(p,k){await p.goto(main+(k?'#a='+k:''));await sign(p,k);}
 const panel=p=>p.locator('#study-journey'),entry=(p,id)=>panel(p).locator('[data-journey-section="'+id+'"]');
 const aMode=p=>p.locator('[data-study-mode="learn"]'), bMode=p=>p.locator('[data-study-mode="practice"]');
 const aPanel=p=>p.locator('[data-study-panel="learn"]'),bPanel=p=>p.locator('[data-study-panel="practice"]');
 const nav=p=>panel(p).locator('[data-journey-curriculum]');
 const revealCurriculum=async p=>{const d=nav(p);const toggle=d.locator('[data-journey-curriculum-toggle]');if(await toggle.isVisible()&&(await toggle.getAttribute('aria-expanded'))==='false')await toggle.click();};
 const equalVisible=async(p,isLearning)=>{await aMode(p).waitFor();await bMode(p).waitFor();await (isLearning?aPanel(p):bPanel(p)).waitFor();assert.equal(await aPanel(p).isVisible(),isLearning);assert.equal(await bPanel(p).isVisible(),!isLearning);};
 const fits=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflows tablet width');
 let p=await make(1180);await p.setViewportSize({width:1180,height:820});await login(p,studyKey);
 await equalVisible(p,true);assert.match(await aMode(p).textContent(),/跟著教材學/);assert.match(await bMode(p).textContent(),/動手練習/);await fits(p);
 await revealCurriculum(p);await entry(p,'dialogue').click();const looked=await panel(p).locator('[data-journey-block]').getAttribute('data-journey-block');
 const box=await panel(p).locator('.j-step-dialog').boundingBox();assert.equal(Math.round(box.width),1180);assert.equal(Math.round(box.height),820);
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/01-tablet-learning.png'});
 await advanceTo(panel(p),panel(p).locator('[data-journey-play-section]'));await panel(p).locator('[data-journey-play-section]').click();await p.waitForFunction(()=>document.querySelector('#study-journey audio:not([hidden])')?.currentTime>0);
 await goHome(panel(p));await bMode(p).click();await p.locator('#study-written').waitFor({state:'attached'});await equalVisible(p,false);await fits(p);
 const [pl,pc]=await Promise.all([p.locator('#study-practice-outline').boundingBox(),p.locator('[data-study-practice-content]').boundingBox()]);assert.ok(pl&&pc&&pl.x+pl.width<pc.x);
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/02-tablet-practice.png'});
 await p.getByRole('button',{name:'打字作答'}).click();await p.locator('#study-written').fill('我跟朋友搭車去。');
 const choose=p.getByRole('button',{name:/第 2 題：/});await choose.waitFor();await choose.click();await p.getByRole('heading',{name:items[1].prompt,exact:true}).waitFor();
 const question=await bPanel(p).locator('h2').filter({hasText:/搭車|她怎麼/}).last().textContent();
 const tabBefore=writes.length;
 await p.getByRole('button',{name:'打字作答'}).click();await p.locator('#study-written').fill('我週末想搭車去圖書館。');
 for(const key of ['lesson','vocab']){
   const d=p.locator('[data-study-practice-drawer="'+key+'"]');await d.waitFor();
   const t=d.locator(':scope > summary');await t.click();assert.equal(await d.evaluate(e=>e.open),true);
   if(key==='lesson')await d.getByText(lines[0].zh,{exact:false}).first().waitFor();
   else await d.getByText('爬山',{exact:false}).first().waitFor();
   assert.equal(await p.locator('#study-written').inputValue(),'我週末想搭車去圖書館。');await t.click();
 }
 await aMode(p).click();await equalVisible(p,true);if(!await panel(p).locator('.j-step-dialog[open]').count())await panel(p).locator('[data-journey-start]').click();assert.equal(await panel(p).locator('[data-journey-block]').getAttribute('data-journey-block'),looked);await goHome(panel(p));
 await bMode(p).click();await equalVisible(p,false);assert.equal(await bPanel(p).locator('h2').filter({hasText:/搭車|她怎麼/}).last().textContent(),question);assert.equal(await p.locator('#study-written').inputValue(),'我週末想搭車去圖書館。');
 assert.equal(writes.length,tabBefore,'opening drawers or changing views must not submit anything');
 await p.setViewportSize({width:820,height:1180});await aMode(p).click();await equalVisible(p,true);if(await panel(p).locator('.j-step-dialog[open]').count())await goHome(panel(p));await fits(p);
 const menu=nav(p),toggle=menu.locator('[data-journey-curriculum-toggle]');await toggle.waitFor();
 if(await toggle.getAttribute('aria-expanded')==='true')await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.equal(await entry(p,'vocabulary').isVisible(),false);
 await toggle.click();await entry(p,'vocabulary').waitFor();assert.equal(await toggle.getAttribute('aria-expanded'),'true');
 if(process.env.SHOTS){await toggle.click();await p.screenshot({path:process.env.SHOTS+'/03-tablet-portrait.png'});}
 await bMode(p).click();await equalVisible(p,false);await fits(p);assert.equal(await p.locator('#study-written').inputValue(),'我週末想搭車去圖書館。');
 await p.getByRole('button',{name:'暫存並離開'}).click();await p.getByRole('heading',{name:'自學已暫存'}).waitFor();
 assert.ok(Object.values(draft.answers).some(v=>v.text==='我週末想搭車去圖書館。'));
 const m=await make(390);await login(m,studyKey);await equalVisible(m,true);await fits(m);
 await bMode(m).click();await equalVisible(m,false);assert.equal(await m.locator('#study-written').inputValue(),'我週末想搭車去圖書館。');
 const teacher=await make(1024);await login(teacher,null);await teacher.locator('#study-learner-preview').waitFor({state:'attached'});
 await teacher.evaluate(f=>{unit={...unit,title:f.title,level:f.level,tbcl:'3',goals:f.goals,goal:f.goals[0],study:f.items.map((v,i)=>({...v,media:{enabled:false},...(i?{}:{reader:f.reader})}))};syncHeader(true);renderItems();showStage('study');},weekend);
 const before=writes.length;await teacher.locator('#study-learner-preview').click();await equalVisible(teacher,true);await bMode(teacher).click();await equalVisible(teacher,false);
 await teacher.getByRole('button',{name:'回教師工作台'}).click();await teacher.locator('#study-learner-preview').waitFor({state:'visible'});
 assert.equal(writes.length,before);
 assert.deepEqual(ai,[]);assert.deepEqual(errors,[]);console.log('PASS portrait/landscape two-mode tabs and collapsible curriculum; both drawers, text and cursor retained; explicit draft save, no AI.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
