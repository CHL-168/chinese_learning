const {advanceTo,checkSource,goHome}=require('./fixture-study-screens.cjs');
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
 await p.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.origin===new URL(main).origin&&['site-ui-language.js','course-home.js','course-home.css'].includes(u.pathname.split('/').at(-1)))return r.fulfill({body:fs.readFileSync(require('node:path').join(__dirname,'..',u.pathname.split('/').at(-1))),contentType:u.pathname.endsWith('.js')?'application/javascript':'text/css'});if(u.href===main)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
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
 async function localeCheck(p,locator,labels,pinned){const locales=['zh-Hant','en','vi','id','ja'];for(let i=0;i<locales.length;i++){await p.locator('#aom-interface-language').selectOption(locales[i]);assert.equal((await locator.textContent()).trim(),labels[i]);if(pinned)assert.equal(await pinned.locator.textContent(),pinned.text);}await p.locator('#aom-interface-language').selectOption('zh-Hant');}
 const panel=p=>p.locator('#study-journey'),entry=(p,id)=>panel(p).locator('[data-journey-module="'+id+'"]');
 async function revealMenu(p){await panel(p).locator('[data-journey-module]').first().waitFor();assert.equal(await panel(p).locator('[data-journey-curriculum]').count(),0);}
 async function openLegacyExercise(p){await p.locator('[data-study-mode=practice]').click();await panel(p).locator('[data-journey-legacy-practice]').click();}
 let p=await make(390);await login(p,studyKey);await panel(p).waitFor({state:'visible'});
 assert.equal(await panel(p).locator('.j-hero h2').count(),0);assert.equal(await panel(p).locator('[data-journey-module]').count(),5);
 await localeCheck(p,panel(p).locator('.j-chunk>h3').first(),['選擇學習內容','Choose learning content','Chọn nội dung học','Pilih materi belajar','学習内容を選ぶ'],{locator:panel(p).locator('.j-hero p'),text:weekend.goals[0]});
 await localeCheck(p,entry(p,'vocabulary').locator('strong'),['詞彙','Vocabulary','Từ vựng','Kosakata','語彙'],{locator:panel(p).locator('.j-hero p'),text:weekend.goals[0]});
 await revealMenu(p);
 for(const s of ['vocabulary','structure','dialogue'])await entry(p,s).waitFor();
 const complete=await p.evaluate(d=>buildHuayuJourney(d),weekend);assert.equal(complete.original.length,lines.length);assert.ok(!complete.sections.some(s=>s.id==='text'),'pure dialogue must not invent original article');
 const imported=await p.evaluate(()=>{const book={sourceChecked:true,source:'【語法點】\nV 起來：說明感覺。\n不但……而且……：兩個好處。\n對……有幫助：說明助益。\n或者／還是：兩種做法。\n改編示例：「你去爬山嗎？」\n---\n【對話】\n小青：你去哪裡？\n阿禾：我去爬山。'};return readApprovedStudy(book);});
 assert.deepEqual(imported.reader.grammar,['V 起來','不但……而且……','對……有幫助','或者／還是']);
 assert.equal(imported.reader.lines.length,2);
 await panel(p).locator('[data-journey-module="vocabulary"]').click();
 await panel(p).getByText('本段生詞',{exact:true}).waitFor();
 await advanceTo(panel(p),panel(p).locator('#study-card-flip'));assert.equal(await panel(p).locator('#study-card-flip').textContent(),'翻面');
 assert.equal(await panel(p).locator('.study-practice h3').textContent(),'爬山');
 assert.equal(await panel(p).locator('.j-screen:not([hidden])').getAttribute('data-journey-screen'),'practice');
 assert.equal(await panel(p).locator('.j-immediate .study-reader').count(),1);
 await panel(p).locator('[data-journey-home]').first().click();await revealMenu(p);
 const structured=complete.sections.find(s=>s.id==='structure').blocks[0].check;assert.ok(structured);
 await entry(p,'structure').click();await advanceTo(panel(p),panel(p).locator('[data-journey-option="'+structured.correct+'"]'));await panel(p).locator('[data-journey-option="'+structured.correct+'"]').click();
 await panel(p).locator('.j-feedback').filter({hasText:'答對了'}).waitFor();assert((await panel(p).locator('.j-feedback').textContent()).includes(structured.evidence));await panel(p).locator('[data-journey-home]').first().click();await revealMenu(p);
 assert(await p.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith('huayu-study-route-v1:')).some(k=>(JSON.parse(sessionStorage.getItem(k)).checked||[]).some(x=>x.startsWith('structure/')))),'understanding check persisted even without old sidebar label');
 await entry(p,'dialogue').click();await panel(p).locator('[data-journey-home]').first().waitFor();
 const blind=panel(p).locator('[data-journey-blind]');await advanceTo(panel(p),blind);await blind.click();assert.equal(await panel(p).locator('.j-reading').first().isVisible(),false);
 await panel(p).locator('[data-journey-play-section]').click();
 await panel(p).locator('audio:not([hidden])').first().waitFor();
 await p.waitForFunction(()=>{const a=document.querySelector('#study-journey audio:not([hidden])');return a&&a.currentTime>0;});
 await blind.click();
 const next=panel(p).locator('[data-journey-screen-next]');if(await next.isEnabled())await next.click();
 const looked=await panel(p).locator('[data-journey-block]').getAttribute('data-journey-block');const savedScreen=await panel(p).locator('.j-screen:not([hidden])').getAttribute('data-journey-screen-index');
 await checkSource(panel(p),lines.length);
 await p.reload();await sign(p,studyKey);await panel(p).getByRole('button',{name:'繼續學習',exact:true}).click();
 assert.equal(await panel(p).locator('[data-journey-block]').getAttribute('data-journey-block'),looked);assert.equal(await panel(p).locator('.j-screen:not([hidden])').getAttribute('data-journey-screen-index'),savedScreen);
 await panel(p).locator('[data-journey-home]').first().click();await revealMenu(p);
 await openLegacyExercise(p);
 await p.getByRole('heading',{name:items[0].prompt,exact:true}).waitFor();
 await localeCheck(p,p.locator('#study-submit-voice'),['確認並上傳給老師','Confirm and upload to teacher','Xác nhận và gửi giáo viên','Konfirmasi dan unggah ke guru','確定して教師に送信'],{locator:p.locator('#study-inline-question'),text:items[0].prompt});
 await p.getByRole('button',{name:'打字作答'}).click();await p.locator('#study-written').fill('我想從學校搭車去。');
 await p.locator('[data-study-mode=learn]').click();
 if(await panel(p).locator('.j-step-dialog[open]').count())await goHome(panel(p));
 await openLegacyExercise(p);await p.locator('#study-written').waitFor({state:'attached'});assert.equal(await p.locator('#study-written').inputValue(),'我想從學校搭車去。');
 await p.getByRole('button',{name:'暫存並離開'}).click();await p.getByRole('heading',{name:'自學已暫存'}).waitFor();
 assert.equal(draft.answers[0].text,'我想從學校搭車去。');
 p=await make(1100);await login(p,articleKey);await entry(p,'text').waitFor();assert.equal(await entry(p,'dialogue').count(),1);assert.equal(await entry(p,'dialogue').isDisabled(),true);
 const art=await p.evaluate(d=>buildHuayuJourney(d),article);assert.equal(art.original.length,3);assert.equal(art.band,'B');
 await entry(p,'text').click();await advanceTo(panel(p),panel(p).getByText('看表達提綱',{exact:true}));await panel(p).getByText('看表達提綱',{exact:true}).click();await panel(p).getByRole('textbox',{name:'讀者要做什麼？',exact:true}).fill('帶證件到櫃台');
 await panel(p).locator('[data-journey-home]').first().click();await revealMenu(p);await entry(p,'text').click();await advanceTo(panel(p),panel(p).getByText('看表達提綱',{exact:true}));await panel(p).getByText('看表達提綱',{exact:true}).click();assert.equal(await panel(p).getByRole('textbox',{name:'讀者要做什麼？',exact:true}).inputValue(),'帶證件到櫃台');
 p=await make(900);await login(p,null);await p.locator('#study-learner-preview').waitFor({state:'attached'});
 await p.evaluate(f=>{unit={...unit,title:f.title,level:f.level,tbcl:'3',goals:f.goals,goal:f.goals[0],study:f.items.map((v,i)=>({...v,media:{enabled:false},...(i?{}:{reader:f.reader})}))};syncHeader(true);renderItems();showStage('study');},weekend);
 const before=writes.length;await p.locator('#study-learner-preview').click();await panel(p).getByText('約同伴並選擇交通方式',{exact:true}).waitFor();
 await p.getByRole('button',{name:'回教師工作台'}).click();await p.locator('#study-learner-preview').waitFor({state:'visible'});
 const scoped=await p.evaluate(async()=>{
  const host=document.createElement('div');document.body.append(host);
  const reader={vocab:[{w:'爬山',tr:'hike'},{w:'拍照',tr:'take pictures'}],grammar:['或者／還是','不但……而且……'],lines:[{sp:'甲',zh:'今天要拍照。'},{sp:'甲',zh:'你想去哪裡？'},{sp:'乙',zh:'不但要爬山，而且要拍照。'}].map((x,index)=>({...x,index}))};
  let events=[];const tick=()=>new Promise(r=>setTimeout(r,0));
  const record=async v=>{events.push(v);return {saved:true};};
  function click(label){const b=[...host.querySelectorAll('button')].find(x=>x.textContent===label);if(!b)throw Error('missing scoped button '+label);b.click();}
  studyReaderPractice(host,reader,reader.lines,{record,scope:{id:'vocabulary',words:['拍照'],lines:[0]}});
  click('翻面');const browsing=events.length;click('我還不熟');await tick();
  click('配對');click('take pictures');await tick();
  click('課文填空');host.querySelector('input').value='拍照';click('核對');await tick();
  host.replaceChildren();
  studyReaderPractice(host,reader,reader.lines,{record,scope:{id:'structure',pattern:'不但……而且……',lines:[2]}});
  host.querySelector('input').value='而且';click('核對');await tick();
  host.remove();return {browsing,events:events.map(({mode,target,line,response})=>({mode,target,line,response}))};
 });
 assert.equal(scoped.browsing,0);
 assert.deepEqual(scoped.events,[{mode:'card',target:1,line:-1,response:'unfamiliar'},{mode:'matching',target:1,line:-1,response:'1'},{mode:'cloze',target:1,line:0,response:'拍照'},{mode:'structure',target:1,line:2,response:'而且'}]);
 assert.equal(writes.length,before);assert.deepEqual(ai,[]);assert.deepEqual(errors,[]);
 console.log('PASS: fixed learner and teacher preview, full dialogue and article-only route, grounded feedback, source recheck, same-tab reading resume, practice draft preserved on return, no learner AI calls.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
