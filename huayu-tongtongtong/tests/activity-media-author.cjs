// Exercise actual teacher authoring UI against isolated Storage and voice provider fixtures.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8');
const url='https://author-media.test/';
const teacher='11111111-1111-4111-8111-111111111111';
const wav=Buffer.alloc(8044);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);wav.fill(128,44);
const sample='data:audio/wav;base64,'+wav.toString('base64');
const mp3='data:audio/mpeg;base64,'+fs.readFileSync(require('node:path').join(__dirname,'../assets/listening-cue.mp3')).toString('base64');
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
const stage=async(page,key)=>page.getByRole('link',{name:new RegExp(key)}).click();
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await b.newPage({viewport:{width:1080,height:800}}),errors=[],provider=[],uploads=[],files=new Map(),ids=new Map();
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  let refuseNextRead=false,draft,failDraftProof=false,heldResolve,heldSignal,holdLast=false,prepDraft=null,prepRevision=0;const prepId='44444444-4444-4444-8444-444444444444';
  const lastRequested=new Promise(resolve=>{heldSignal=resolve});
  const ledger=new Map();
  page.setDefaultTimeout(9000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url());
   if(u.href===url)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
   if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   if(u.pathname.startsWith('/storage/')){
    const path=u.pathname.split('/huayu-activity-media/')[1];
    assert.equal(q.headers().authorization,'Bearer fixture');
    if(q.method()==='POST'){
     assert.equal(q.headers()['x-upsert'],'false');assert(!files.has(path));
     files.set(path,{data:q.postDataBuffer(),mime:q.headers()['content-type']});uploads.push(path);
     return r.fulfill({headers,json:{ok:true}});
    }
    if(refuseNextRead){refuseNextRead=false;return r.fulfill({status:403,headers,json:{}});}
    const saved=files.get(path);if(!saved)return r.fulfill({status:404,headers,json:{}});
    return r.fulfill({headers,contentType:saved.mime,body:saved.data});
   }
   const args=q.postDataJSON()||{},op=u.pathname.split('/').pop().replace('huayu_launch_','');
   if(op==='activity_media_asset'){
    if(args.p_action==='register'){assert(files.has(args.p_path));ids.set(args.p_id,args.p_path);return r.fulfill({headers,json:{ok:true,id:args.p_id,path:args.p_path}});}
    if(args.p_action==='resolve')return r.fulfill({headers,json:{ok:true,assets:args.p_ids.flatMap(id=>ids.has(id)?[{id,path:ids.get(id)}]:[])}});
   }
   if(op==='study_draft'&&args.p_action==='save')draft=structuredClone(args.p_items);
   if(op==='prep_drafts'){
    if(args.p_action==='save'){assert.equal(args.p_revision,prepRevision||null);assert.equal(args.p_id,prepRevision?prepId:null);prepDraft=structuredClone(args.p_data);return r.fulfill({headers,json:{id:prepId,revision:++prepRevision}});}
    if(args.p_action==='read')return r.fulfill({headers,json:{id:prepId,revision:prepRevision,snapshot:prepDraft}});
    return r.fulfill({headers,json:{items:[]}});
   }
   if(op==='study_audio_batch'){
    const key=args.p_scope;let row=ledger.get(key);
    if(args.p_action!=='inspect'){
     row={found:true,state:args.p_action==='done'?'done':args.p_action==='pause'?'paused':'running',done:args.p_done,total:args.p_total};
     ledger.set(key,row);
    }
    return r.fulfill({headers,json:{ok:true,...(row||{found:false})}});
   }
   if(op==='huayu-azure-tts'&&holdLast&&args.text.includes('第13句')){
    heldSignal();await new Promise(resolve=>{heldResolve=resolve});
   }
   if(op.includes('tts')||op==='huayu-slide-media')provider.push(op);
   const json={
    token:{access_token:'fixture',user:{id:teacher}},dashboard:{allowed:true,units:[],links:[],learners:[],work:[]},
    history:{classes:[],assignments:[],work:[]},snapshot_list:[],study_audio_asset:{ok:true,audio:null},
    study_draft:{ok:true,items:failDraftProof&&args.p_action==='load'?[]:draft},
    activity_media_storage_status:{ok:true,bucket:'huayu-activity-media',maxAssetBytes:1048576},
    'huayu-azure-tts':{audio:mp3,provider:'azure',voices:(args.turns||[args]).map(t=>t.voice==='male'?'zh-TW-YunJheNeural':'zh-TW-HsiaoChenNeural')},'huayu-assessment-tts':{audio:mp3,provider:'openai'},'huayu-slide-media':{image:png}
   }[op]||{ok:true};
   return r.fulfill({headers,json});
  });
  await page.goto(url);await page.locator('#who').fill('teacher@example.test');await page.locator('#pass').fill('fixture');await page.locator('#form button').click();
  await page.waitForSelector('#prep-steps',{state:'attached'});
  await page.evaluate(({sample,mp3})=>{
   const line={sp:'男',zh:'我們一起搭車去臺南。',py:'',tr:'',voice:sample};
   const v={prompt:'這個週末想去哪裡？',stimulus:'週末搭車去臺南。',example:'我想搭車。',options:[],reader:{lines:[line],vocab:[],grammar:[]},media:{source:'upload',enabled:true,read:{prompt:true},pending:true,audio:sample}};
   const q={type:'listening',tocflType:'a-list-dialogue-text',stimulus:'阿哲（男）：你想去哪裡？\n小晴（女）：我想去臺南。',prompt:'小晴想去哪裡？',options:['臺北','臺南','臺中','宜蘭'],answer:1,reason:'對話提到臺南。',audio:mp3};
   unit={...unit,title:'認識臺灣 | 媒體驗收',source:'教材：臺灣交通與文化，請用中文介紹你最近查到的旅遊資訊。'.repeat(4),sourceChecked:true,tbcl:'5',level:'B2',goals:['安排活動'],goal:'安排活動',minutes:120,method:'任務型',slides:[],study:[v],exam:[q]};
   syncHeader(true);renderItems();showStage('study');
  },{sample,mp3});
  const panel=page.locator('.study-audio-editor'),synth=panel.getByRole('button',{name:'合成並套用本題音檔'});
  refuseNextRead=true;
  await synth.click();
  await panel.getByRole('status').getByText(/媒體讀寫未成功/).waitFor();
  assert.equal(await page.evaluate(()=>unit.study[0].media.audio),sample);
  await synth.click();await panel.getByText('已合成並套用到草稿；請試聽核對。').waitFor();
  await panel.getByRole('button',{name:'合成參考說法音檔'}).click();
  await panel.getByText('已合成並套用到草稿；請試聽核對。').last().waitFor();
  await panel.getByRole('button',{name:'試聽參考說法'}).click();await panel.locator('audio[aria-label="參考說法音檔"][src]').waitFor();
  const typed=await page.evaluate(()=>[unit.study[0].media.playlistIds[0],unit.study[0].referenceVoice.playlistIds[0]]);
  assert(typed.every(id=>ids.has(id)));assert.equal(await page.evaluate(()=>unit.study[0].media.audio),undefined);
  await page.getByText('本活動情境圖（選用）',{exact:true}).click();
  await page.getByRole('button',{name:'生成情境圖',exact:true}).click();
  await page.waitForFunction(()=>!!unit.study[0].imageId);
  const image=await page.evaluate(()=>unit.study[0].imageId);
  assert(ids.has(image));
  await page.locator('#study-save-private').click();
  await page.locator('#note').filter({hasText:'已儲存私人自學草稿並核對讀回內容，未核准、未發放。'}).waitFor();
  await page.locator('.work-feedback').filter({hasText:'已儲存私人自學草稿並核對讀回內容，未核准、未發放。'}).waitFor();
  assert.equal(draft[0].imageId,image);assert(!draft[0].media.audio);
  await stage(page,'學習評量');
  await page.locator('.exam-next-staff > summary').click();
  assert.equal(await page.getByRole('button',{name:'將既有聽力音檔轉存獨立媒體庫',exact:true}).count(),1);
  const generate=page.getByRole('button',{name:'生成作答用聽力音檔'});
  refuseNextRead=true;await generate.click();await page.locator('#note').getByText(/媒體讀寫未成功/).waitFor();
  assert.equal(await page.evaluate(()=>unit.exam[0].audio),mp3);
  await generate.click();await page.waitForFunction(()=>!!unit.exam[0].voiceId);
  const old=await page.evaluate(()=>unit.exam[0].voiceId);assert(ids.has(old));
  const learnerAudio=page.locator('.exam-next-student audio');
  await learnerAudio.waitFor({state:'attached'});await page.waitForFunction(()=>document.querySelector('.exam-next-student audio')?.readyState>=1);
  assert.equal(await learnerAudio.getAttribute('src'),mp3);
  const approval=page.getByRole('button',{name:'已試聽，確認音檔符合本題'});
  assert.equal(await approval.isDisabled(),true);assert.equal(await page.evaluate(()=>pendingAssessmentAudio(unit.exam[0])),true);
  await learnerAudio.evaluate(a=>a.play());await approval.click();assert.equal(await page.evaluate(()=>pendingAssessmentAudio(unit.exam[0])),false);
  await page.getByText('題目或選項圖片',{exact:true}).click();
  await page.getByRole('button',{name:'生成情境圖',exact:true}).click();await page.waitForFunction(()=>!!unit.exam[0].imageId);
  assert.equal(await page.evaluate(()=>draftExamPayload().items[0].voiceId),old);
  assert.equal(await page.evaluate(()=>draftExamPayload().items[0].audio),undefined);
  await page.evaluate(()=>paperWork(unit).set('half',{items:unit.exam,band:'B',index:0}));
  await page.getByRole('combobox',{name:'卷型',exact:true}).selectOption('half');
  await page.getByRole('button',{name:'整卷檢視',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'整卷檢視'});await dialog.locator('summary').click();
  await dialog.locator('img[src]').waitFor();await dialog.locator('audio[src]').waitFor();
  await page.getByRole('button',{name:'關閉整卷檢視',exact:true}).click();
  await stage(page,'學生自學');
  const initialRemote=structuredClone(draft);
  const prepData=await page.evaluate(()=>{
   const reader={lines:Array.from({length:13},(_,i)=>({sp:i%2?'女':'男',zh:'這是第'+(i+1)+'句用來核對的臺灣華語。',py:'',tr:''})),vocab:[],grammar:[]};
   unit.study=[{prompt:'你今天想去哪裡？',reader,media:{enabled:false,read:{prompt:true}}}];
   renderItems();return prepUserKey;
  });
  holdLast=true;const before=provider.filter(x=>x==='huayu-azure-tts').length;
  await page.locator('#study-audio-batch-all').click();
  await Promise.race([lastRequested,new Promise((_,reject)=>setTimeout(()=>reject(Error('13th sentence was not requested')),38000).unref())]);
  await page.locator('#study-learner-preview').click();
  const concurrent=page.frameLocator('#teacher-concurrent-preview iframe');
  await concurrent.locator('#teacher-preview-exit').waitFor();
  assert.equal(await page.locator('#reviewed').count(),1,'new isolated preview preserves teacher DOM and storage controls');
  assert.equal(await page.evaluate(()=>prepBatchBusy()&&!!$('source')),true);
  heldResolve();holdLast=false;
  await page.waitForFunction(()=>!studyAudioRuns.has(unit),{},{timeout:12000});
  await concurrent.locator('#teacher-preview-exit').waitFor();
  assert.equal(await page.locator('#reviewed').count(),1,'finishing the batch must not replace the isolated student preview');
  assert.equal(await page.locator('#teacher-concurrent-preview[open]').count(),1);
  assert.deepEqual(draft,initialRemote,'the batch must not overwrite the distinct saved study draft');assert.equal(prepDraft.unit.study[0].reader.lines.filter(l=>l.playlistIds?.length).length,13,'completed private preparation draft must survive isolated student preview');
  const lines=await page.evaluate(key=>JSON.parse(sessionStorage.getItem(key)).unit.study[0].reader.lines,prepData);
  assert.equal(lines.length,13);assert(lines.every(l=>l.playlistIds.length===1&&l.voice===undefined));
  const readback=await page.evaluate(async()=>Promise.all([0,12].map(i=>readActivityMedia(unit.study[0].reader.lines[i].playlistIds[0]))));
  assert.deepEqual(readback,[mp3,mp3],'typed references resolve to original bytes even while isolated preview remains open');
  assert.equal(provider.filter(x=>x==='huayu-azure-tts').length-before,13);
  const child=page.frames().find(f=>f.url().endsWith('#teacher-preview-frame'));assert(child);
  await assert.rejects(child.evaluate(id=>readActivityMedia(id),lines[12].playlistIds[0]),/媒體不屬於/,'snapshot cannot read newly synthesized media until reopened');
  assert.equal(await child.evaluate(id=>readActivityMedia(id),lines[0].playlistIds[0]),mp3,'snapshot existing media still reads exact stored bytes');
  await concurrent.locator('#teacher-preview-exit').click();
  await page.locator('#teacher-concurrent-preview').waitFor({state:'detached'});
  assert.match(await page.locator('#study-audio-batch-note').textContent(),/音檔已備妥 13／13.*已同步暫存至教材庫/);
  await page.locator('#study-audio-batch-all').click();
  assert.match(await page.locator('#study-audio-batch-note').textContent(),/沒有待合成項目/);
  assert.equal(provider.filter(x=>x==='huayu-azure-tts').length-before,13,'retry must not trigger synthesis of completed assets');
  failDraftProof=true;
  await page.locator('#study-save-private').click();
  await page.locator('#note').getByText(/讀回尚未確認一致/).waitFor();
  assert.equal(await page.evaluate(()=>unit.study[0].reader.lines.length),13);
  failDraftProof=false;
  await page.locator('#study-save-private').click();
  await page.locator('#note').getByText(/已儲存私人自學草稿並核對讀回內容/).waitFor();
  assert.deepEqual(draft[0].reader.lines,lines);
  assert.deepEqual(errors,[]);
  assert(provider.includes('huayu-azure-tts')&&provider.includes('huayu-assessment-tts')&&provider.includes('huayu-slide-media'));
  console.log('PASS: teacher Azure and OpenAI; verified independent assets; failed read-back preserves legacy; image generation, teacher review, private draft, exam inspect, 13/13 Azure while student preview is open, no unsolicited remote save, mismatch handling and readback');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
