const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const target='https://study-audio.test/',html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8');
const wav=Buffer.alloc(8044);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);wav.fill(128,44);
const sample='data:audio/wav;base64,'+wav.toString('base64');
const azureMp3='data:audio/mpeg;base64,'+fs.readFileSync(require('node:path').join(__dirname,'../assets/listening-cue.mp3')).toString('base64');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await b.newPage({viewport:{width:380,height:760}}),errors=[],dialogs=[],calls=[],saved=new Map(),files=new Map(),ids=new Map(),ledger=new Map();
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  page.setDefaultTimeout(9000);page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('dialog',d=>{dialogs.push(d.message());d.dismiss();});
  let failure=true,draft=null,revision=0;const draftId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  await page.route('**/*',async r=>{
   const req=r.request(),u=req.url();let json={ok:true};
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,target))return;
   if(u===target+'vendor/pinyin-pro-3.29.5.js')return r.fulfill({body:fs.readFileSync(require('node:path').join(__dirname,'../vendor/pinyin-pro-3.29.5.js')),contentType:'application/javascript'});
   if(u===target)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
   if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
   if(u.includes('/auth/v1/token'))json={access_token:'fixture',user:{id:'11111111-1111-4111-8111-111111111111'}};
   if(u.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
   if(u.endsWith('_history'))json={classes:[],assignments:[],work:[]};
   if(u.endsWith('_snapshot_list'))json=[];
   if(u.includes('/huayu-activity-media/')){
    const path=u.split('/huayu-activity-media/')[1];
    if(req.method()==='POST'){files.set(path,{bytes:req.postDataBuffer(),type:req.headers()['content-type']});return r.fulfill({headers,json:{ok:true}});}
    const asset=files.get(path);
    return asset?r.fulfill({headers,body:asset.bytes,contentType:asset.type}):r.fulfill({headers,status:404});
   }
   if(u.endsWith('_activity_media_storage_status'))json={ok:true,bucket:'huayu-activity-media',maxAssetBytes:1048576};
   if(u.endsWith('_activity_media_asset')){
    const x=req.postDataJSON();
    if(x.p_action==='register'){assert(files.has(x.p_path));ids.set(x.p_id,x.p_path);json={ok:true,id:x.p_id,path:x.p_path};}
    if(x.p_action==='resolve')json={ok:true,assets:x.p_ids.filter(id=>ids.has(id)).map(id=>({id,path:ids.get(id)}))};
   }
   if(u.endsWith('_prep_drafts')){const x=req.postDataJSON();if(x.p_action==='save'){assert.equal(x.p_revision,revision||null);assert.equal(x.p_id,revision?draftId:null);draft=structuredClone(x.p_data);json={id:draftId,revision:++revision};}else if(x.p_action==='read')json={id:draftId,revision,snapshot:draft};else if(x.p_action==='list')json={items:[]};}
   if(u.endsWith('_study_audio_batch')){
    const x=req.postDataJSON(), key=x.p_scope;
    if(x.p_action!=='inspect')ledger.set(key,{found:true,state:x.p_action==='done'?'done':x.p_action==='pause'?'paused':'running',done:x.p_done,total:x.p_total});
    json={ok:true,...(ledger.get(key)||{found:false})};
   }
   if(u.endsWith('_study_audio_asset')){
    const x=req.postDataJSON();if(x.p_action==='write')saved.set(x.p_key,x.p_audio);
    json={ok:true,key:x.p_key,audio:saved.get(x.p_key)||null};
   }
   if(u.endsWith('/huayu-azure-tts')){
    calls.push(req.postDataJSON().text);
    if(failure){failure=false;return r.fulfill({status:503,headers,json:{error:'測試：語音服務暫不可用'}});}
    json={provider:'azure',audio:azureMp3,voices:[req.postDataJSON().voice==='male'?'zh-TW-YunJheNeural':'zh-TW-HsiaoChenNeural']};
   }
   return r.fulfill({json,headers});
  });
  await page.goto(target);await page.locator('#who').fill('teacher@example.test');await page.locator('#pass').fill('fixture');await page.locator('#form button').click();
  await page.waitForSelector('#prep-steps',{state:'attached'});
  await page.evaluate(sample=>{
   const v={prompt:'這個週末想去哪裡？',stimulus:'下雨了。',example:'我想去圖書館。',options:[],media:{source:'upload',enabled:true,read:{prompt:true},pending:true,audio:sample}};
   unit={...unit,title:'週末計畫：隔離測試',source:'教材',tbcl:'3',level:'A2',goals:['安排週末活動'],goal:'安排週末活動',minutes:100,method:'溝通型',slides:[],study:[v],exam:[]};
   syncHeader(true);renderItems();showStage('study');
  },sample);
  const panel=page.locator('.study-audio-editor'),item=panel.getByRole('region',{name:'題目音檔'}),ref=panel.getByRole('region',{name:'參考說法音檔'});
  const synth=item.getByRole('button',{name:'合成並套用本題音檔'}),synthRef=ref.getByRole('button',{name:'合成參考說法音檔'});
  assert.equal(await panel.getByText('進階：上傳、逐段試聽或移除音檔').evaluate(e=>e.parentElement.open),false);
  await item.getByText(/舊音檔可核對，但不會在新版播放/).waitFor();await synth.click();
  await item.getByRole('status').getByText(/語音服務暫不可用/).waitFor();
  assert.equal(await page.evaluate(()=>unit.study[0].media.source),'upload');
  await synth.click();await item.getByText('已合成並套用到草稿；請試聽核對。').waitFor();
  assert.equal(await page.evaluate(()=>unit.study[0].media.source),'study_playlist');
  assert.equal(await page.evaluate(()=>unit.study[0].referenceVoice),undefined);
  await synthRef.click();await ref.getByText('已合成並套用到草稿；請試聽核對。').waitFor();
  const reference=await page.evaluate(()=>unit.study[0].referenceVoice.base);
  assert.equal(reference,'我想去圖書館。');assert.equal(calls.length,3);
  await ref.getByRole('button',{name:'試聽參考說法'}).click();
  await ref.locator('audio:not([hidden])').waitFor();
  await page.getByRole('textbox',{name:'參考說法',exact:true}).fill('我想留在家看書。');
  await ref.getByText(/參考說法已變更/).waitFor();
  await panel.getByText('進階：上傳、逐段試聽或移除音檔').click();
  await panel.getByRole('button',{name:'移除本題音檔'}).click();
  await item.getByText('本題音檔已從草稿移除。').waitFor();
  assert.equal(await page.evaluate(()=>unit.study[0].referenceVoice.base),reference);
  const batch=page.getByRole('region',{name:'全課音檔'}),begin=batch.getByRole('button',{name:'合成全課缺少的音檔（Azure）'});
  await begin.click();
  await batch.getByRole('status').getByText(/音檔已備妥 2／2/).waitFor();
  assert.equal(await page.evaluate(()=>unit.study[0].referenceVoice.base),'我想留在家看書。');
  assert.equal(await page.evaluate(()=>unit.study[0].media.source),'study_playlist');
  await begin.click();await batch.getByText(/沒有待合成項目/).waitFor();
  assert.deepEqual(dialogs,[]);assert.deepEqual(errors,[]);
  console.log('PASS: narrow teacher layout; primary question / reference synthesis independent; old audio remains on failure, status is local, playback works, reference edit marked, advanced removal only changes selected track.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
