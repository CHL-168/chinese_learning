const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const site='https://video-fixture.test/launch.html',html=fs.readFileSync(require('node:path').join(__dirname,'../launch.html'),'utf8');
const invite='a'.repeat(64),id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0'),work=id(1),uid=id(2),teacher=id(3),video=id(4),videoPath=teacher+'/'+video+'.vwebm';
// Silent synthetic video fixture, no real student/media or external network.
const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'huayu-video-fixture-'));const clip=require('node:path').join(dir,'test.webm');let bytes;try{execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=c=blue:s=64x64:r=10:d=1','-an','-c:v','libvpx',clip]);bytes=fs.readFileSync(clip);}finally{fs.rmSync(dir,{recursive:true,force:true});}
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
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
