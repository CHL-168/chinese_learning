// Real teacher-entry browser flow with isolated AI, Azure, storage and draft fixtures.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8');
const url='https://study-full-course.test/', teacher='11111111-1111-4111-8111-111111111111', draftId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const imageId='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',foreignId='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
const wav=Buffer.alloc(8044);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);wav.fill(128,44);
const sample='data:audio/wav;base64,'+wav.toString('base64');
const azureMp3='data:audio/mpeg;base64,'+fs.readFileSync(require('node:path').join(__dirname,'../assets/listening-cue.mp3')).toString('base64');
const imagePath=teacher+'/'+imageId+'.png',files=new Map(),ids=new Map(),ledger=new Map();
const kept={focus:'教師保留重點',practice:'教師設計練習',transfer:'教師設定新情境'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:800}}),errors=[],guides=[],tts=[],uploads=[],linked=[];
  let draft=null,revision=0,guideFails=true,audioFails=true,releaseTTS,ttsEntered;const pendingTTS=new Promise(resolve=>ttsEntered=resolve);
  page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url()),op=u.pathname.split('/').pop().replace('huayu_launch_','');let json={ok:true};
   const finish=j=>route.fulfill({headers,json:j});
   if(u.href===url)return route.fulfill({body:html,contentType:'text/html; charset=utf-8'});
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   if(!u.hostname.endsWith('.supabase.co'))return route.abort();
   if(u.pathname.includes('/storage/v1/object/')){
    const slide=u.pathname.includes('/huayu-slide-scenes/'),path=u.pathname.split(slide?'/huayu-slide-scenes/':'/huayu-activity-media/')[1];
    if(req.method()==='POST'){assert(!slide);uploads.push(path);files.set(path,{bytes:req.postDataBuffer(),mime:req.headers()['content-type']});return finish({ok:true});}
    const file=slide&&path===imagePath?{bytes:Buffer.from(png.split(',')[1],'base64'),mime:'image/png'}:files.get(path);
    return file?route.fulfill({headers,body:file.bytes,contentType:file.mime}):route.fulfill({headers,status:403});
   }
   const args=req.postDataJSON()||{};
   if(op==='token')json={access_token:'fixture',user:{id:teacher}};
   if(op==='dashboard')json={allowed:true,units:[],links:[],learners:[],work:[]};
   if(op==='history')json={classes:[],assignments:[],work:[]};
   if(op==='snapshot_list')json=[];
   if(op==='prep_drafts'){
    if(args.p_action==='save'){
     assert.equal(args.p_revision,revision||null);assert.equal(args.p_id,revision?draftId:null);
     draft=structuredClone(args.p_data);revision++;json={id:draftId,revision};
    }else if(args.p_action==='list')json={items:revision?[{id:draftId,title:'週末計畫：完整批次',step:1,revision}]:[]};
    else if(args.p_action==='read')json={id:draftId,revision,snapshot:draft};
   }
   if(op==='huayu-launch'){
    assert.equal(args.draftScope,'study_guidance');assert.equal(typeof args.studyTarget.prompt,'string');assert(!args.source.includes('【只重做這一題的自學引導】'));assert(Array.isArray(args.studyMissing));assert.equal(typeof args.studyExistingGuidance.focus,'string');
    const prompt=args.studyTarget.prompt;guides.push(prompt);
    if(prompt==='第三題'&&guideFails){guideFails=false;return route.fulfill({headers,status:429,json:{error:'teacher_limit',code:'teacher_limit'}});}
    json={draft:{study:[{material:{focus:'AI生成的注意事項',practice:'先回答問題，再說出理由。',transfer:'換成朋友問你的計畫。'}}]}};
   }
   if(op==='huayu-azure-tts'){
    tts.push(args.text);
    if(tts.length===3){ttsEntered();await new Promise(resolve=>releaseTTS=resolve);}
    if(tts.length===2&&audioFails){audioFails=false;return route.fulfill({headers,status:503,json:{error:'測試暫時失敗'}});}
    json={provider:'azure',audio:azureMp3,voices:[args.voice==='male'?'zh-TW-YunJheNeural':'zh-TW-HsiaoChenNeural']};
   }
   if(op==='activity_media_storage_status')json={ok:true,bucket:'huayu-activity-media',maxAssetBytes:1048576};
   if(op==='study_audio_asset')json={ok:true,audio:null};
   if(op==='study_audio_batch'){
    const key=args.p_scope;if(args.p_action!=='inspect')ledger.set(key,{found:true,state:args.p_action==='done'?'done':args.p_action==='pause'?'paused':'running',done:args.p_done,total:args.p_total});
    json={ok:true,...(ledger.get(key)||{found:false})};
   }
   if(op==='slide_image_asset')json={ok:true,assets:args.p_ids.filter(id=>id===imageId).map(id=>({id,path:imagePath}))};
   if(op==='activity_media_link_slide'){
    assert.equal(args.p_id,imageId);linked.push(args.p_id);ids.set(imageId,{id:imageId,path:imagePath,bucket:'huayu-slide-scenes'});json={ok:true,id:imageId,bucket:'huayu-slide-scenes'};
   }
   if(op==='activity_media_asset'){
    if(args.p_action==='register'){assert(files.has(args.p_path));ids.set(args.p_id,{id:args.p_id,path:args.p_path});json={ok:true,id:args.p_id,path:args.p_path};}
    if(args.p_action==='resolve')json={ok:true,assets:args.p_ids.filter(id=>ids.has(id)).map(id=>ids.get(id))};
   }
   return finish(json);
  });
  const login=async()=>{await page.locator('#who').fill('teacher@example.test');await page.locator('#pass').fill('fixture');await page.locator('#form button').click();await page.waitForSelector('#prep-steps',{state:'attached'});};
  await page.goto(url);await login();
  await page.evaluate(({kept,imageId,foreignId})=>{
   const row=(prompt,material,extras={})=>({prompt,material,options:[],media:{enabled:false,read:{prompt:true}},...extras});
   const study=[row('第一題',kept),row('第二題',{focus:'保留教師重點',transfer:'保留教師情境'},{stimulus:'小青想去公園。',example:'我想和朋友去公園。',media:{enabled:true,read:{stimulus:true,prompt:true}},studyGuidePending:true}),row('第三題',{}, {studyGuidePending:true})];
   study[0].reader={lines:[{sp:'女',zh:'星期六想去哪裡？'}],vocab:[],grammar:[]};
   unit={...unit,title:'週末計畫：完整批次',source:'周末計畫涉及旅行與休息，學習者先討論天氣，再協調交通。星期六如果下雨，可以去圖書館或者在家閱讀，星期日可以到公園與朋友見面。',tbcl:'3',level:'A2',goals:['安排週末計畫'],goal:'安排週末計畫',method:'溝通型',minutes:100,slides:[{title:'活動',imageId,alt:'朋友在公園'},{title:'另一頁',imageId,alt:'公園'},{title:'無權限圖片',imageId:foreignId}],study,exam:[{type:'reading',prompt:'他在哪裡？',stimulus:'他在圖書館。',options:['圖書館','公園'],answer:0,reason:'原文。'}]};
   syncHeader(true);sourceReview.checked=sourceReview.parts.map(()=>true);unit.sourceChecked=true;planOK=true;$('approval').checked=true;renderItems();showStage('study');
  },{kept,imageId,foreignId});
  const guideBox=page.getByRole('checkbox',{name:/全課缺少的引導/}),audioBox=page.getByRole('checkbox',{name:/全課缺少的音檔/}),note=page.locator('#study-audio-batch-note'),begin=page.locator('#study-audio-batch-all');
  await guideBox.check();await audioBox.uncheck();await begin.click();
  await note.getByText(/引導已備妥 1／2 項。.*24 小時用量/).waitFor();
  assert.deepEqual(guides,['第二題','第三題']);assert.deepEqual(draft.unit.study[0].material,kept);
  assert.equal(draft.unit.study[1].material.focus,'保留教師重點');assert.equal(draft.unit.study[1].material.transfer,'保留教師情境');assert.equal(draft.unit.study[1].material.practice,'先回答問題，再說出理由。');
  assert.equal(draft.unit.study[2].material.focus,undefined);assert.equal(tts.length,0);
  // Reload and sign back in; same-tab draft must retain the completed item.
  await page.reload();await login();{const navToggle=page.locator('#staff-navigation-toggle');if(await navToggle.isVisible()&&await navToggle.getAttribute('aria-expanded')==='false')await navToggle.click();await page.getByRole('link',{name:'學生自學'}).click();}
  assert.deepEqual(await page.evaluate(()=>unit.study[0].material),kept);
  await guideBox.check();await audioBox.check();await begin.click();
  await note.getByText(/音檔已備妥 1／3 項.*已同步暫存至教材庫/).waitFor();
  assert.match(await note.innerText(),/全課進度 2／4 項/);
  assert.deepEqual(guides,['第二題','第三題','第三題']);
  assert.equal(draft.unit.study[2].material.focus,'AI生成的注意事項');assert.equal(draft.unit.study[0].reader.lines[0].playlistIds.length,1);
  assert.equal(tts.length,2);
  const first=tts[0];await begin.click();await pendingTTS;
  await page.locator('#teacher-generation-status').waitFor({state:'visible'});
  assert.match(await page.locator('#teacher-generation-status-text').innerText(),/合成自學語音/);
  assert.equal(await page.locator('#study-generate').isDisabled(),true);
  const lockedRev=revision,priorAudio=draft.unit.study[0].reader.lines[0].playlistIds[0];
  await page.locator('#teacher-generation-preview-study').click();
  const pv=page.frameLocator('#teacher-concurrent-preview iframe');
  await pv.locator('#teacher-preview-exit').waitFor();
  const detached=page.frames().find(f=>f.url().endsWith('#teacher-preview-frame'));
  assert(detached);
  assert.equal(await detached.evaluate(()=>jwt),'','child must never obtain the teacher credential');
  assert.match(await detached.evaluate(id=>readActivityMedia(id),priorAudio),/^data:audio\//);
  await assert.rejects(detached.evaluate(id=>readActivityMedia(id),foreignId),/媒體不屬於/);
  await pv.locator('#teacher-preview-exit').click();await page.locator('#teacher-concurrent-preview').waitFor({state:'detached'});
  {const navToggle=page.locator('#staff-navigation-toggle');if(await navToggle.isVisible()&&await navToggle.getAttribute('aria-expanded')==='false')await navToggle.click();await page.getByRole('link',{name:'學習評量'}).click();}
  await page.locator('#exam-learner-preview').click();await pv.locator('#exam-preview-question').waitFor();
  assert.equal(await pv.locator('#app h2').innerText(),'他在哪裡？');
  await pv.locator('#teacher-preview-exit').click();await page.locator('#teacher-concurrent-preview').waitFor({state:'detached'});
  await page.locator('#teacher-generation-preview-deck').click();await page.locator('#classroom-presenter').waitFor();await page.locator('[data-class-close]').click();
  assert.equal(revision,lockedRev,'three pure previews must not touch the checkpoint');
  assert.equal(await page.evaluate(()=>prepBatchBusy()&&studyFullCourseRuns.has(unit)&&!!$('source')),true);
  {const navToggle=page.locator('#staff-navigation-toggle');if(await navToggle.isVisible()&&await navToggle.getAttribute('aria-expanded')==='false')await navToggle.click();await page.getByRole('link',{name:'學生自學'}).click();}releaseTTS();
  await note.getByText(/音檔已備妥 2／2 項.*已同步暫存至教材庫/).waitFor();
  await page.locator('#teacher-generation-status').waitFor({state:'hidden'});
  assert.equal(await page.locator('#study-generate').isDisabled(),false);
  assert.equal(tts.filter(t=>t===first).length,1,'completed reader audio never synthesized again');
  assert.equal(draft.unit.study[1].media.playlistIds.length,2);assert.equal(draft.unit.study[1].referenceVoice.playlistIds.length,1);
  const previousCount=tts.length;await begin.click();await note.getByText(/沒有待合成項目/).waitFor();assert.equal(tts.length,previousCount);
  await page.getByRole('checkbox',{name:'也為尚未啟用語音的活動補齊提問與情境'}).check();await begin.click();
  await note.getByText(/音檔已備妥 2／2 項.*已同步暫存至教材庫/).waitFor();
  assert.equal(draft.unit.study[0].media.enabled,true);assert.equal(draft.unit.study[2].media.enabled,true);
  assert.equal(tts.length,previousCount+2);
  // Select a current slide's image via the teacher's thumbnail picker.
  await page.getByText('本活動情境圖（選用）',{exact:true}).click();
  await page.getByText('帶入本課簡報既有圖片',{exact:true}).click();
  const use=page.getByRole('button',{name:'沿用第 1、2 頁圖片',exact:true});await use.waitFor();
  await page.waitForFunction(()=>!document.querySelector('button[aria-label="沿用第 1、2 頁圖片"]')?.disabled);
  const before=uploads.length;await use.click();
  await page.waitForFunction(id=>unit.study[0].imageId===id,imageId);
  assert.deepEqual(linked,[imageId]);assert.equal(uploads.length,before,'reuse must not upload image bytes');
  assert.equal(await page.evaluate(()=>unit.study[0].imageMedia),undefined);
  await page.getByText('本活動情境圖（選用）',{exact:true}).click();
  await page.getByRole('button',{name:'從草稿移除自學情境圖',exact:true}).click();
  assert.equal(await page.evaluate(()=>unit.study[0].imageId),undefined);
  assert.deepEqual(errors,[]);
  console.log('PASS: teacher duplicate-safe guidance, independent/combined batch selection, quota and Azure interruption, local/durable draft resume, no synthesis of already completed tasks, current slide thumbnail reuse by UUID without uploads, image removal.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
