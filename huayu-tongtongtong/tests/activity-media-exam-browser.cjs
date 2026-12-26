const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const site='https://exam-media-isolated.test/launch.html', html=fs.readFileSync(require('node:path').join(__dirname,'../launch.html'),'utf8');
const invite='a'.repeat(64),id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0'),work=id(1),uid=id(2);
const audioId=id(3),imageId=id(4),audioPath=uid+'/'+audioId+'.wav',imagePath=uid+'/'+imageId+'.png';
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'*'};
const wav=Buffer.alloc(6444,128);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/RicAAAAASUVORK5CYII=','base64');
const items=[{type:'listening',prompt:'這位旅客要去哪裡？',options:['車站','學校'],hasStoredAudio:true,hasStoredMedia:true},{type:'reading',prompt:'請選出文中提到的地方。',stimulus:'小明到了學校。',options:['學校','車站']}];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const p=await b.newPage({viewport:{width:390,height:760}});p.setDefaultTimeout(6000);
 const observations=[],errors=[];let cursor=0,missing=true,done=false,advance=0;
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname;
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(route,site))return;
  if(url.href===site)return route.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  assert.equal(url.hostname,'gwfgsooznfdhouzvyjnl.supabase.co');
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(path.includes('/storage/v1/object/authenticated/huayu-activity-media/')){
   assert.equal(req.headers().authorization,'Bearer test-valid-learner');assert.equal(cursor,0);
   if(path.endsWith(audioPath))return route.fulfill({headers,contentType:'audio/wav',body:wav});
   if(path.endsWith(imagePath))return missing?route.fulfill({headers,status:404,json:{}}):route.fulfill({headers,contentType:'image/png',body:png});
   throw Error('unexpected media object');
  }
  const data=req.postDataJSON()||{};let json={ok:true};
  if(path==='/auth/v1/token')json={access_token:'test-valid-learner',user:{id:uid}};
  else if(path.endsWith('_open'))json={kind:'exam',title:'認識臺灣｜測試',items};
  else if(path.endsWith('_item_review'))json={ok:true,items:[],work_id:work};
  else if(path.endsWith('_attempts')){
   if(data.p_action==='result')json={ok:true,work_id:work,score:2,total:2,done:true,notes:[]};
   else json={ok:true,current:{id:work,number:1,done},attempts:[]};
  }else if(path.endsWith('_exam_forward')){
   if(data.p_action==='commit'){assert.equal(data.p_index,cursor);assert.equal(data.p_choice,0);cursor++;advance++;}
   if(data.p_action==='submit')done=true;
   json={ok:true,work_id:work,next_index:cursor,total:2,ready:cursor===2,done,score:2,notes:[]};
  }else if(path.endsWith('_activity_media_asset')){
   assert.deepEqual(data,{p_action:'read_exam',p_token:invite,p_index:cursor,p_work:work});
   observations.push(cursor);
   json={ok:true,media:cursor===0?{voiceId:audioId,imageId,choiceImageIds:[null,imageId]}:{},assets:cursor===0?[{id:audioId,path:audioPath},{id:imageId,path:imagePath}]:[]};
  }
  return route.fulfill({headers,json});
 });
 await p.goto(site+'#a='+invite);
 await p.locator('#who').fill('h000000000000001');await p.locator('#pass').fill('fixture-pass');await p.getByRole('button',{name:'登入',exact:true}).click();
 await p.locator('#begin').click();
 await p.getByRole('button',{name:'重讀本題圖音'}).waitFor();
 assert.equal(await p.locator('#go').isDisabled(),true);assert.equal(advance,0);assert.deepEqual(observations,[0]);
 missing=false;await p.getByRole('button',{name:'重讀本題圖音'}).click();
 await p.getByRole('img',{name:'本題情境圖'}).waitFor();
 assert.equal(await p.locator('#assessment-answer-phase').isHidden(),true);
 await p.locator('#play-listen').click();await p.waitForFunction(()=>document.querySelector('#listen')?.currentTime>0);await p.locator('#assessment-answer-phase').waitFor({state:'visible',timeout:18000});await p.getByRole('img',{name:'選項 2 插圖'}).waitFor();
 await p.locator('[name=choice][value="0"]').check();await p.locator('#go').click();
 await p.getByRole('heading',{name:items[1].prompt}).waitFor();
 await p.locator('[name=choice][value="0"]').check();await p.locator('#go').click();
 await p.locator('#exam-submit').click();
 await p.getByRole('heading',{name:'結束考試，請查看評量結果',exact:true}).waitFor();await p.locator('#exam-view-result').click();await p.getByRole('heading',{name:'已交卷',exact:true}).waitFor();
 assert.deepEqual(observations,[0,0,1]);assert.equal(advance,2);assert.deepEqual(errors,[]);
 console.log('PASS browser: initial safe stored-audio flag, current item only, image/option/audio read, reload asset after missing, no answer commit while blocked, two items and submit');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
