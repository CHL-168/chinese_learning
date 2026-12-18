// Exercise actual teacher authoring UI against isolated Storage and voice provider fixtures.
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8');
const url='https://author-media.test/';
const teacher='11111111-1111-4111-8111-111111111111';
const wav=Buffer.alloc(8044);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);wav.fill(128,44);
const sample='data:audio/wav;base64,'+wav.toString('base64');
const mp3='data:audio/mpeg;base64,'+cp.execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','sine=frequency=440:duration=0.5','-f','mp3','pipe:1']).toString('base64');
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
const stage=async(page,key)=>page.getByRole('link',{name:new RegExp(key)}).click();
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await b.newPage({viewport:{width:1080,height:800}}),errors=[],provider=[],uploads=[],files=new Map(),ids=new Map();
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  let refuseNextRead=false,draft;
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
   if(op.includes('tts')||op==='huayu-slide-media')provider.push(op);
   const json={
    token:{access_token:'fixture',user:{id:teacher}},dashboard:{allowed:true,units:[],links:[],learners:[],work:[]},
    history:{classes:[],assignments:[],work:[]},snapshot_list:[],study_audio_asset:{ok:true,audio:null},
    study_draft:{ok:true,items:draft},
    activity_media_storage_status:{ok:true,bucket:'huayu-activity-media',maxAssetBytes:1048576},
    'huayu-azure-tts':{audio:sample,provider:'azure'},'huayu-assessment-tts':{audio:mp3,provider:'openai'},'huayu-slide-media':{image:png}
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
  await page.getByText('已儲存私人自學草稿，未核准、未發放。',{exact:true}).waitFor();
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
  assert.deepEqual(errors,[]);
  assert(provider.includes('huayu-azure-tts')&&provider.includes('huayu-assessment-tts')&&provider.includes('huayu-slide-media'));
  console.log('PASS: teacher Azure and OpenAI; verified independent assets; failed read-back preserves legacy; image generation, teacher review, private draft, exam inspect');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
