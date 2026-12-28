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
const errors=[],ai=[],writes=[];const studyRoutes=new Map(),studyEvents=[],classId='11111111-1111-4111-8111-111111111111',linkId='22222222-2222-4222-8222-222222222222',releaseId='33333333-3333-4333-8333-333333333333';let draft={ok:true,work_id:attempt,rev:0,cursor:0,answers:{},done:false};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
async function make(width,{offlineProgress=false}={}){const p=await b.newPage({viewport:{width,height:820}});p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.href===main)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(u.origin===new URL(main).origin&&/\/(?:site-ui-language\.js|course-home\.js|course-home\.css)$/.test(u.pathname))return r.fulfill({body:fs.readFileSync(require('node:path').join(__dirname,'..',u.pathname.split('/').pop())),contentType:u.pathname.endsWith('.css')?'text/css':'application/javascript'});
  if(u.hostname!=='gwfgsooznfdhouzvyjnl.supabase.co')return r.fulfill({status:404,body:''});
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
  const f=q.postDataJSON()||{},op=u.pathname.split('/').pop(),keys=f.p_token===articleKey?article:weekend;let j;
  if(u.pathname.includes('/functions/')){ai.push(op);return r.fulfill({status:500,headers,json:{error:'AI forbidden in learner harness'}});}
  if(op==='token')j={access_token:jwt,user:{id:who}};
  else if(op.endsWith('_dashboard'))j={allowed:true,units:[],links:[],work:[],learners:[]};
  else if(op==='huayu_launch_history')j={classes:[],assignments:[],work:[]};
  else if(op.endsWith('_snapshot_list'))j=[];
  else if(op==='huayu_launch_open')j=keys;
  else if(op==='huayu_launch_study_learning'){
   if(offlineProgress)return r.fulfill({status:503,headers,json:{error:'isolated offline fixture'}});
   let state=studyRoutes.get(f.p_token)||{ok:true,unit:releaseId,rev:0,route:null,results:[]};
   if(f.p_action==='route'){assert.equal(f.p_release,releaseId);assert.equal(f.p_rev,state.rev);state={...state,rev:state.rev+1,route:f.p_payload};studyRoutes.set(f.p_token,state);}
   if(f.p_action==='event'){assert.equal(f.p_release,releaseId);const q=f.p_payload;studyEvents.push(q);const rows=state.results.slice(),key=rows.findIndex(x=>x.mode===q.mode&&q.target===x.target&&q.line===x.line),prior=rows[key],latest=q.mode==='card'?q.response:q.mode==='matching'&&q.response===String(q.target)?'correct':'wrong';const rec={mode:q.mode,target:q.target,line:q.line,term:'爬山',latest,attempted:(prior?.attempted||0)+(q.mode==='card'?0:1),wrong:(prior?.wrong||0)+(latest==='wrong'?1:0)};if(key<0)rows.push(rec);else rows[key]=rec;state={...state,results:rows};studyRoutes.set(f.p_token,state);j={...state,event:q.id};}
   else j=state;
  }else if(op==='huayu_launch_study_learning_history'){assert.equal(f.p_class,classId);assert.equal(f.p_link,linkId);j={ok:true,unit:releaseId,seats:['1'],rows:(studyRoutes.get(studyKey)?.results||[]).map(r=>({...r,seat:'1',evidence:'hike'})),routes:[{seat:'1',completed:1}]};}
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
 const panel=p=>p.locator('#study-journey'),entry=(p,id)=>panel(p).locator('[data-journey-module="'+id+'"]');
 async function revealMenu(p){await panel(p).locator('[data-journey-module]').first().waitFor();assert.equal(await panel(p).locator('[data-journey-curriculum]').count(),0);}
 async function openReview(p){await p.locator('[data-study-mode=practice]').click();await panel(p).locator('[data-journey-review-card]').waitFor();}
 async function openLegacyExercise(p){await p.locator('[data-study-mode=practice]').click();await panel(p).locator('[data-journey-legacy-practice]').click();}
 let p=await make(390);await login(p,studyKey);await panel(p).waitFor({state:'visible'});
 const reviewCard=p=>panel(p).locator('[data-journey-review-card]'),reviewCounts=async p=>await reviewCard(p).locator('[data-journey-review-counts] strong').allTextContents();
 assert.equal(await reviewCard(p).count(),0,'learning home has no duplicate review widget');assert.equal(await panel(p).locator('[data-journey-module]').count(),5);await openReview(p);assert.deepEqual(await reviewCounts(p),['0','0','0']);
 await reviewCard(p).getByText('目前已同步的紀錄沒有待複習項目；仍可自由練習。',{exact:true}).waitFor();
 assert.ok(await p.evaluate(()=>{const review=document.querySelector('[data-journey-review-card]'),module=document.querySelector('[data-journey-module]');return !!(review.compareDocumentPosition(module)&Node.DOCUMENT_POSITION_FOLLOWING)}),'review entrance is before the curriculum cards');
 const summary=await p.evaluate(()=>studyPracticeReviewSummary([['字卡',[{idx:0,w:'爬山'}],'card'],['配對',[{idx:0,w:'爬山'}],'matching'],['語法對話填空',[{idx:0,help:'不但……而且……',line:2}],'structure']],[
 {mode:'card',target:0,line:-1,latest:'unfamiliar'},{mode:'matching',target:0,line:-1,latest:'wrong'},
 {mode:'structure',target:0,line:2,latest:'wrong'},{mode:'structure',target:0,line:5,latest:'wrong'},
 {mode:'card',target:9,line:-1,latest:'unfamiliar'}]));
 assert.deepEqual(summary,{words:['爬山'],grammar:['不但……而且……'],count:3},'counts use current canonical practice targets, not orphaned or duplicate rows');
 assert.equal(await panel(p).getByText('今天想學多久？',{exact:true}).count(),0);
 await p.locator('[data-study-mode=learn]').click();await entry(p,'vocabulary').click();await advanceTo(panel(p),panel(p).locator('[data-journey-complete]'));await panel(p).locator('[data-journey-complete]').click();
 await p.waitForFunction(()=>document.querySelector('[data-study-route-status]')?.textContent==='學習位置已同步。');
 assert.equal(studyRoutes.get(studyKey).route.completed.length,1);
 await panel(p).locator('[data-journey-home]').first().click();await openReview(p);
 await panel(p).getByRole('button',{name:'開始詞句練習',exact:true}).click();
 const exercise=panel(p).locator('.study-reader');
 await exercise.getByRole('button',{name:'翻面',exact:true}).click();assert.equal(studyEvents.length,0,'browsing is not an error');
 await exercise.getByRole('button',{name:'我還不熟',exact:true}).click();await exercise.getByText('已儲存這次練習紀錄。',{exact:true}).waitFor();
 assert.equal(studyEvents[0].response,'unfamiliar');
 await exercise.getByRole('button',{name:'配對',exact:true}).click();
 await exercise.getByRole('button',{name:'take pictures',exact:true}).click();await p.waitForFunction(()=>document.querySelector('.study-reader [role=status]')?.textContent==='再看看課文，試試別的意思。');
 await p.waitForFunction(()=>[...document.querySelectorAll('.study-reader [role=status]')].some(x=>x.textContent==='已儲存這次練習紀錄。'));assert.equal(studyEvents.length,2);
 assert.deepEqual(await reviewCounts(p),['1','0','2'],'distinct words separate from practice instances');
 assert.ok(await reviewCard(p).getByRole('button',{name:'不熟／常錯詞句複習',exact:true}).evaluate(x=>x.classList.contains('j-primary')));
 await p.locator('#aom-interface-language').selectOption('en');
 await reviewCard(p).getByText('Start by reviewing items last answered incorrectly or marked unfamiliar.',{exact:true}).waitFor();
 await reviewCard(p).getByText('爬山',{exact:true}).waitFor();
 await p.locator('#aom-interface-language').selectOption('zh-Hant');
 await panel(p).getByRole('button',{name:'不熟／常錯詞句複習',exact:true}).click();
 await panel(p).getByText('不熟與常錯詞句複習',{exact:true}).waitFor();
 await exercise.getByRole('button',{name:'我記得',exact:true}).click();
 await p.waitForFunction(()=>[...document.querySelectorAll('[data-journey-review-counts] strong')].map(x=>x.textContent).join(',')==='1,0,1');
 await exercise.getByRole('button',{name:'再練一次',exact:true}).click();
 assert.equal(await exercise.getByRole('button',{name:'字卡',exact:true}).count(),0,'resolved card drops from active targeted queue');
 await exercise.getByRole('button',{name:'go hiking',exact:true}).click();
 await p.waitForFunction(()=>[...document.querySelectorAll('[data-journey-review-counts] strong')].map(x=>x.textContent).join(',')==='0,0,0');
 await exercise.getByRole('button',{name:'再練一次',exact:true}).click();
 await panel(p).getByText('目前可供複習的紀錄沒有待加強項目。先試試一般詞句練習。',{exact:true}).waitFor();
 await reviewCard(p).getByRole('button',{name:'開始詞句練習',exact:true}).waitFor();
 await p.locator('[data-study-mode=learn]').click();if(await panel(p).locator('.j-step-dialog[open]').count())await goHome(panel(p));await revealMenu(p);
 for(const s of ['vocabulary','structure','dialogue'])await entry(p,s).waitFor();
 const complete=await p.evaluate(d=>buildHuayuJourney(d),weekend);assert.equal(complete.original.length,lines.length);assert.ok(!complete.sections.some(s=>s.id==='text'),'pure dialogue must not invent original article');
 const structured=complete.sections.find(s=>s.id==='structure').blocks[0].check;assert.ok(structured);
 await entry(p,'structure').click();await advanceTo(panel(p),panel(p).locator('[data-journey-option="'+structured.correct+'"]'));await panel(p).locator('[data-journey-option="'+structured.correct+'"]').click();
 await panel(p).locator('.j-feedback').filter({hasText:'答對了'}).waitFor();assert((await panel(p).locator('.j-feedback').textContent()).includes(structured.evidence));await panel(p).locator('[data-journey-home]').first().click();await revealMenu(p);
 await p.waitForFunction(()=>document.querySelector('[data-study-route-status]')?.textContent==='學習位置已同步。');assert((studyRoutes.get(studyKey).route.checked||[]).some(k=>k.startsWith('structure/')),'underlying understanding check still saved');
 await entry(p,'dialogue').click();await panel(p).locator('[data-journey-home]').first().waitFor();
 const blind=panel(p).locator('[data-journey-blind]');await advanceTo(panel(p),blind);await blind.click();assert.equal(await panel(p).locator('.j-reading').first().isVisible(),false);
 await panel(p).locator('[data-journey-play-section]').click();
 await panel(p).locator('audio:not([hidden])').first().waitFor();
 await p.waitForFunction(()=>{const a=document.querySelector('#study-journey audio:not([hidden])');return a&&a.currentTime>0;});
 await blind.click();
 const next=panel(p).locator('[data-journey-screen-next]');if(await next.isEnabled())await next.click();
 const looked=await panel(p).locator('[data-journey-block]').getAttribute('data-journey-block');
 await checkSource(panel(p),lines.length);
 await p.waitForFunction(()=>document.querySelector('[data-study-route-status]')?.textContent==='學習位置已同步。');
 await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await p.reload();await sign(p,studyKey);await panel(p).getByRole('button',{name:'繼續學習',exact:true}).click();
 assert.equal(await panel(p).locator('[data-journey-block]').getAttribute('data-journey-block'),looked);
 await panel(p).locator('[data-journey-home]').first().click();await revealMenu(p);
 await openLegacyExercise(p);
 await p.getByRole('heading',{name:items[0].prompt,exact:true}).waitFor();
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
 assert.equal(writes.length,before);
 // In teacher workbench, use existing history page with authorized synthetic class data.
 await p.evaluate(({classId,linkId,releaseId,who})=>{learningHistory(document.querySelector('#works'),{classes:[{id:classId,label:'測試班'}],links:[{id:linkId,class_id:classId,kind:'study',title:'週末計畫',unit_id:releaseId}],work:[],learners:[],units:[]},{title:x=>x||'',okAudio:()=>false});showStage('history');},{classId,linkId,releaseId,who});
 await p.getByLabel('班級',{exact:true}).selectOption(classId);
 await p.getByLabel('詞句練習活動',{exact:true}).selectOption(linkId);
 const hist=p.locator('.history-study-review');await hist.getByText('常錯詞彙／構式（按答錯次數）',{exact:true}).waitFor();
 await hist.getByLabel('詞句練習學生').selectOption('1');
 await hist.getByText(/1 位已同步學習位置/).waitFor();
 await hist.getByText(/字卡自評：已自評 1 種項目／1 筆學生×項目紀錄／1 位學生/).waitFor();
 await hist.getByText(/配對：已作答 1 種項目／1 筆學生×項目紀錄／1 位學生/).waitFor();
 const chart=hist.getByRole('list',{name:'常錯詞彙與構式答錯次數長條圖'}),rank=chart.getByRole('button',{name:/詞彙｜爬山/});
 await chart.waitFor();assert.equal(await rank.locator('.fill').evaluate(x=>x.style.width),'100%');
 await rank.click();await hist.getByText('目前檢視：詞彙｜爬山',{exact:true}).waitFor();
 assert.equal(await hist.locator('[data-study-term-detail]').count(),1);
 assert.equal(await hist.locator('[data-study-term-detail]').getAttribute('open'),'');
 await hist.getByText(/教材線索：hike/).waitFor();await hist.getByText(/座號 1｜/).first().waitFor();
 const locs=['en','vi','id','ja','zh-Hant'], historyTitles=['Class learning history','Lịch sử học tập của lớp','Riwayat belajar kelas','クラスの学習履歴','班級學習歷程'], progressTitles=['Class progress overview','Tổng quan tiến độ lớp','Ringkasan kemajuan kelas','クラス進捗一覧','班級進度一覽'], filterLabels=['Clear word/sentence filter','Xóa lọc từ/câu','Hapus filter kata/kalimat','語句フィルターを解除','清除詞句篩選'];
 for(let n=0;n<locs.length;n++){
  await p.locator('#aom-interface-language').selectOption(locs[n]);
  await p.getByRole('heading',{name:historyTitles[n],exact:true}).waitFor();
  await p.getByRole('heading',{name:progressTitles[n],exact:true}).waitFor();
  await hist.getByRole('button',{name:filterLabels[n],exact:true}).waitFor();
  assert.equal(await hist.locator('[data-study-term-detail]').count(),1);
  assert.match(await hist.locator('[data-study-term-detail]').innerText(),/爬山/);
  assert.match(await hist.locator('[data-study-term-detail]').innerText(),/hike/);
 }
 await hist.getByRole('button',{name:'清除詞句篩選'}).click();assert.equal(await hist.locator('[data-study-term-detail]').count(),2);

 // Regression from live acceptance: old approved packages must never show an empty
 // learning page, and selected approved independent versions have a visible release control.
 await p.evaluate(()=>student({kind:'study',title:'僅有練習的既有活動',items:[{prompt:'你想去哪裡？'}]},{preview:true,onClose:()=>{}}));
 await p.getByText(/這份活動目前只提供練習/).waitFor();
 await p.getByRole('button',{name:'動手練習',exact:true}).waitFor();
 // Open a fresh teacher session for the new source and release controls.
 p=await make(1000);await login(p,null);await p.locator('#prep-steps').waitFor({state:'attached'});
 await p.evaluate(({classId,releaseId})=>{
  const legacy='44444444-4444-4444-8444-444444444444';
  unit={...unit,tbcl:'5',level:'B2',tbclTheme:'文化',tbclThemes:['文化']};syncHeader(true);
  newSource('【課文】\\n今天我們一起去圖書館。','新教材',[]);
  teacherView={allowed:true,historyReady:true,classPublishReady:true,classes:[{id:classId,label:'測試班'}],units:[{id:releaseId,title:'核准自學',level:'A2'},{id:legacy,title:'既有教材',level:'A2'}],links:[],learners:[],work:[],snapshotKinds:{[releaseId]:'study'}};
  showStage('study');
 },{classId,releaseId});
 assert.equal(await p.locator('#tbcl').inputValue(),'','new material requires explicit teacher level');
 assert.equal(await p.evaluate(()=>readTBCLThemes().length),0);
 assert.equal(await p.locator('#issue-host-study').evaluate(e=>e.open),false,'empty generation screen starts compact');
 // From the class course library, selecting an existing approved version must
 // explicitly reveal the collapsed distribution panel, even with an empty draft.
 await p.evaluate(()=>{showStage('courses');drawCourseLibrary(teacherView);});
 await p.locator('#saved-courses').getByRole('button',{name:'發放自學',exact:true}).click();
 assert.equal(await p.locator('#issue-host-study').evaluate(e=>e.open),true);
 assert.equal(await p.locator('#units').inputValue(),releaseId);
 await p.locator('#publish-class').selectOption(classId);
 const issue=p.getByRole('button',{name:'發放給所選班級',exact:true});
 await issue.waitFor({state:'visible'});assert.equal(await issue.isEnabled(),true);
 await p.locator('#units').selectOption('44444444-4444-4444-8444-444444444444');
 await p.getByRole('button',{name:'開啟已核准內容，確認自學後發放',exact:true}).waitFor({state:'visible'});
 await p.getByText(/需先獨立核准自學教材/).waitFor();
 const offline=await make(390,{offlineProgress:true});await login(offline,studyKey);await openReview(offline);
 await reviewCard(offline).getByText('目前未取得練習紀錄，不能判定待加強項目。',{exact:true}).waitFor();
 assert.equal(await reviewCard(offline).locator('[data-journey-review-counts]').isVisible(),false);
 await reviewCard(offline).getByRole('button',{name:'開始詞句練習',exact:true}).click();
 await reviewCard(offline).getByRole('button',{name:'翻面',exact:true}).waitFor();
 assert.deepEqual(ai,[]);assert.deepEqual(errors,[]);
 console.log('PASS: learner suggested route, real card/matching evidence not browsing, targeted review, server resume without local data, class/individual teacher stats, full dialogue and article-only route, practice draft preserved, teacher preview and no learner AI calls.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
