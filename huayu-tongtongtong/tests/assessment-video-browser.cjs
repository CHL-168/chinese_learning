const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const site='https://video-fixture.test/launch.html',html=fs.readFileSync(require('node:path').join(__dirname,'../launch.html'),'utf8');
const invite='a'.repeat(64),id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0'),work=id(1),uid=id(2),teacher=id(3),video=id(4),videoPath=teacher+'/'+video+'.vwebm';
// Silent synthetic video fixture, no real student/media or external network.
const bytes=Buffer.from('GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAALfEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggLJ7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAj0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WI31YzLLmhFnmcgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QF9eEA4JCwgUC6gUCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WI31YzLLmhFnlnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QSDngQCjw4EAAICQAwCdASpAAEAAAEcIhYWIhYSIAgICdaoD+AIG6EFcMdITAFVYAP7/TRL//FhX8WFfxYV/8WFf/PzO7cX85gCjloEAZADRAQAFEKwAGAAYWC/0AAiOgACjloEAyADRAQAFEKwAGAAYWC/0AAiOgACjloEBLADRAQAFEKwAGAAYWC/0AAiOgACjloEBkADRAQAFEKwAGAAYWC/0AAiOgACjloEB9ADRAQAFEKwAGAAYWC/0AAiOgACjloECWADRAQAFEKwAGAAYWC/0AAiOgACjloECvADRAQAFEBAUYABhYL/QACI6AACjloEDIADRAQAFEKwAGAAYWC/0AAiOgACjloEDhADRAQAFEKwAGAAYWC/0AAiOgAAcU7trkbuPs4EAt4r3gQHxggGj8IED','base64');
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'*'};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const p=await b.newPage();p.setDefaultTimeout(8000);let missing=true,requests=0;const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url());if(u.href===site)return r.fulfill({body:html,contentType:'text/html'});
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,site))return;
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  if(req.method()==='OPTIONS')return r.fulfill({headers,status:204});
  if(u.pathname.includes('/storage/v1/object/authenticated/huayu-activity-media/')){
   assert.equal(req.headers().authorization,'Bearer fixture-learner');assert.ok(u.pathname.endsWith(videoPath));requests++;
   return missing?r.fulfill({headers,status:404,json:{}}):r.fulfill({headers,body:bytes,contentType:'video/webm'});
  }
  const data=req.postDataJSON()||{},path=u.pathname;let json={ok:true};
  if(path==='/auth/v1/token')json={access_token:'fixture-learner',user:{id:uid}};
  else if(path.endsWith('_open'))json={kind:'exam',title:'影片測試',items:[{type:'speaking',prompt:'請描述影片',hasStoredVideo:true}]};
  else if(path.endsWith('_attempts'))json={ok:true,current:{id:work,number:1,done:false},attempts:[]};
  else if(path.endsWith('_exam_forward')){assert.equal(data.p_action,'state');json={ok:true,work_id:work,next_index:0,total:1,ready:false,done:false};}
  else if(path.endsWith('_activity_media_asset')){assert.deepEqual(data,{p_action:'read_exam',p_token:invite,p_index:0,p_work:work});json={ok:true,media:{videoId:video},assets:[{id:video,path:videoPath}]};}
  return r.fulfill({headers,json});
 });
 await p.goto(site+'#a='+invite);await p.locator('#who').fill('h000000000000001');await p.locator('#pass').fill('fixture-pass');await p.getByRole('button',{name:'登入',exact:true}).click();
 await p.locator('#begin').click();await p.getByRole('button',{name:'重讀本題圖音'}).waitFor();
 assert.equal(await p.locator('#go').isDisabled(),true);assert.equal(requests,1);
 missing=false;await p.getByRole('button',{name:'重讀本題圖音'}).click();
 const movie=p.getByLabel('本題影片');await movie.waitFor();await p.waitForFunction(()=>document.querySelector('video[aria-label="本題影片"]')?.readyState>=2);
 assert.equal(await movie.evaluate(v=>v.videoWidth),64);await movie.evaluate(v=>v.play());await p.waitForFunction(()=>document.querySelector('video[aria-label="本題影片"]')?.currentTime>0);
 assert.equal(requests,2);assert.deepEqual(errors,[]);
 console.log('PASS browser video: silent decoded WebM, own current-item credentials, failure blocks commit, re-read and playback');
 const author=await b.newPage();author.setDefaultTimeout(8000);author.on('pageerror',e=>errors.push(e.message));author.on('dialog',d=>d.accept());
 const uploads=new Map(),registry=new Map();let refuseRead=false,failedReadDone;const failedRead=new Promise(resolve=>{failedReadDone=resolve});
 await author.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url());if(u.href===site)return r.fulfill({body:html,contentType:'text/html'});
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,site))return;
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  if(req.method()==='OPTIONS')return r.fulfill({headers,status:204});
  if(u.pathname.includes('/storage/v1/object/')){
   const path=u.pathname.split('/huayu-activity-media/')[1];assert.equal(req.headers().authorization,'Bearer fixture-teacher');
   if(req.method()==='POST'){
    assert.equal(req.headers()['x-upsert'],'false');assert.equal(req.headers()['content-type'],'video/webm');assert.ok(path.startsWith(teacher+'/')&&path.endsWith('.vwebm'));assert(!uploads.has(path));
    uploads.set(path,req.postDataBuffer());return r.fulfill({headers,json:{ok:true}});
   }
   if(refuseRead){refuseRead=false;await r.fulfill({headers,status:403,json:{}});failedReadDone();return;}
   if(!uploads.has(path))return r.fulfill({headers,status:404,json:{}});return r.fulfill({headers,body:uploads.get(path),contentType:'video/webm'});
  }
  const data=req.postDataJSON()||{},op=u.pathname.split('/').at(-1).replace('huayu_launch_','');let json={ok:true};
  if(op==='token')json={access_token:'fixture-teacher',user:{id:teacher}};
  if(op==='dashboard')json={allowed:true,units:[],links:[],learners:[],work:[]};
  if(op==='history')json={classes:[],assignments:[],work:[]};
  if(op==='snapshot_list')json=[];
  if(op==='activity_media_storage_status')json={ok:true,bucket:'huayu-activity-media',maxAssetBytes:1048576};
  if(op==='activity_media_asset'&&data.p_action==='register'){assert(uploads.has(data.p_path));registry.set(data.p_id,data.p_path);json={ok:true,id:data.p_id,path:data.p_path};}
  if(op==='activity_media_asset'&&data.p_action==='resolve')json={ok:true,assets:data.p_ids.flatMap(id=>registry.has(id)?[{id,path:registry.get(id)}]:[])};
  return r.fulfill({headers,json});
 });
 await author.goto(site);await author.locator('#who').fill('teacher@example.test');await author.locator('#pass').fill('fixture');await author.locator('#form button').click();
 await author.waitForSelector('#prep-steps',{state:'attached'});
 await author.evaluate(()=>{
  unit={...unit,title:'影片私有儲存',source:'教材：生活中的活動。'.repeat(10),sourceChecked:true,tbcl:'3',level:'A2',goals:['描述活動'],goal:'描述活動',minutes:20,method:'任務型',slides:[],study:[],exam:[{type:'speaking',tocflType:'a-speak-video',stimulus:'PRIVATE SCRIPT',videoBrief:'PRIVATE SCRIPT',prompt:'請描述影片',example:'看到了什麼？'}]};
  syncHeader(true);renderItems();showStage('exam');
 });
 await author.locator('.exam-next-staff > summary').click();
 let input=author.getByLabel('口語描述影片',{exact:true});await input.setInputFiles({name:'silent.webm',mimeType:'video/webm',buffer:bytes});
 await author.waitForFunction(()=>!!unit.exam[0].videoId);
 const vid=await author.evaluate(()=>unit.exam[0].videoId);assert(registry.has(vid));assert.equal(await author.evaluate(()=>unit.exam[0].videoUrl),undefined);
 const teacherMovie=author.getByLabel('口語描述影片預覽');await teacherMovie.waitFor();await author.waitForFunction(()=>document.querySelector('video[aria-label="口語描述影片預覽"]')?.videoWidth===64);
 assert.deepEqual(uploads.get(registry.get(vid)),bytes);
 refuseRead=true;await author.getByLabel('口語描述影片',{exact:true}).setInputFiles({name:'replacement.webm',mimeType:'video/webm',buffer:bytes});
 await failedRead;await author.waitForFunction(()=>!busy);
 assert.equal(await author.evaluate(()=>unit.exam[0].videoId),vid);assert.equal(registry.size,1);
 assert.deepEqual(errors,[]);console.log('PASS teacher private video upload, readback and preview');

}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
