const {chromium}=require('playwright'),a=require('node:assert/strict'),fs=require('node:fs');
const site='https://paper-run.fixture.test/launch.html', html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8').replaceAll('gwfgsooznfdhouzvyjnl.supabase.co','paper-db.fixture.test');
const count=Number(process.argv[3]||20), n=count===20?9:23;
const full=process.env.WEEKEND_FIXTURE&&fs.readFileSync(process.env.WEEKEND_FIXTURE,'utf8');
const source=full?full.split('\n').slice(5,18):['林同學：你們週末要去哪裡？','黃同學：我們要和家人去爬山。','林同學：你要搭車還是開車去？','黃同學：我想開車去。'];
const wav=Buffer.alloc(6444,128);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);const sample='data:audio/wav;base64,'+wav.toString('base64');
const fakeFile=require('node:path').join(require('node:os').tmpdir(),'huayu-test-mic-'+process.pid+'.wav');const fake=Buffer.from(wav);for(let k=44;k<fake.length;k++)fake[k]=128+Math.round(44*Math.sin(k*.1));fs.writeFileSync(fakeFile,fake);process.on('exit',()=>{try{fs.unlinkSync(fakeFile)}catch{}});
const mk=j=>{const type=j<n?'reading':j<2*n?'listening':'speaking';return {itemId:'fixture-'+j,type,tocflType:({reading:'a-read-comprehension',listening:'a-list-dialogue-text',speaking:'a-speak-answer'})[type],prompt:type==='listening'?'從對話找出第 '+(j+1)+' 項資訊。':'週末計畫第 '+(j+1)+' 道任務',stimulus:type==='listening'?source.slice(0,4).join('\n')+'\n測試講稿不可外露'+j:source[j%source.length],reason:'只在核對和交卷後看得到的解析'+j,options:type==='speaking'?[]:['爬山','休息','坐車','拍照'],answer:type==='speaking'?null:0,...(type==='listening'?{audio:sample,gapEmbedded:true}:{})}};
const exam=Array.from({length:count},(_,j)=>mk(j));
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST,OPTIONS','access-control-allow-headers':'*'};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+fakeFile]});try{
 const p=await b.newPage({viewport:{width:1050,height:800}});p.setDefaultTimeout(12000);const errors=[], unexpected=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.href===site)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(u.hostname!=='paper-db.fixture.test')return r.fulfill({status:404,body:''});
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
  const path=u.pathname.split('/').pop();let j;
  if(path==='token')j={access_token:'teacher-fixture',user:{id:'00000000-0000-4000-8000-000000000001'}};
  else if(path.endsWith('_dashboard'))j={allowed:true,units:[],links:[],work:[],learners:[]};
  else if(path.endsWith('_history'))j={classes:[],assignments:[],work:[]};
  else if(path.endsWith('_class_links')||(path.endsWith('_item_review')&&q.postDataJSON()?.p_action==='teacher_summary'))j={ok:true,items:[],links:[]};
  else if(path.endsWith('_snapshot_list'))j=[];
  else if(path.endsWith('_library_archive')&&q.postDataJSON()?.p_action==='list')j={items:[]};
  else if(path.endsWith('_prep_drafts')||path.endsWith('_exam_draft')||path.endsWith('_study_draft')){const x=q.postDataJSON();if(x.p_action!=='read'&&x.p_action!=='load'&&x.p_action!=='list')unexpected.push(path+':'+x.p_action);j={ok:true,items:[]};}
  else{unexpected.push(path+':'+JSON.stringify(q.postDataJSON()));j={ok:true,items:[]};}
  return r.fulfill({headers,json:j});
 });
 await p.goto(site);await p.locator('#who').fill('teacher@fixture.test');await p.locator('#pass').fill('teacher-fixture');await p.getByRole('button',{name:'登入',exact:true}).click();await p.locator('#exam-edits').waitFor({state:'attached'});
 await p.evaluate(({exam,source,count})=>{unit={...unit,title:'週末計畫｜隔離驗收',source:source.join('\n'),sourceChecked:true,level:'A2',tbcl:'3',goals:['安排週末行程'],goal:'安排週末行程',examPaper:count===20?'half':'full',exam};syncHeader(true);showStage('exam');renderItems();},{exam,source,count});
 await p.getByRole('button',{name:'整卷試答（學生視角）',exact:true}).click();
 const trial=p.locator('dialog[open]').last();await trial.locator('#q20-start').waitFor();a.equal(await trial.locator('#q20-start').isEnabled(),true,'teacher must not be blocked by microphone preflight');
 await trial.locator('#q20-start').click();
 const step=i=>trial.locator('.step').getByText(new RegExp('第 '+i+'／'+count+' 題'));
 const audioWait=()=>p.waitForFunction(()=>document.querySelector('#q20-next')?.disabled===false);
 for(let i=1;i<=count;i++){
  await step(i).waitFor();
  if(i>2*n){
   await trial.locator('#q20-rec').click();const stop=trial.locator('#q20-stop');await stop.isEnabled();await p.waitForTimeout(1500);await stop.click();
   const replay=trial.locator('#q20-replay');await replay.waitFor({state:'visible'});
   const recorded=await replay.evaluate(async el=>{const r=await fetch(el.src),b=await r.arrayBuffer(),c=new AudioContext(),size=b.byteLength;try{const x=await c.decodeAudioData(b);return {size,frames:x.length}}finally{await c.close()}});
   a(recorded.size>0&&recorded.frames>0,JSON.stringify(recorded));
   await trial.locator('#q20-voice').click();
  }else{
   if(i>n){a(!(await trial.textContent()).includes('測試講稿不可外露'));await trial.locator('#q20-play').click();await p.waitForFunction(()=>document.querySelector('#q20-audio')?.currentTime>0);await audioWait();}
   await trial.locator('[name=q20-choice][value="0"]').check();
  }
  await trial.locator('#q20-next').click();
 }
 await trial.locator('#q20-submit').click();await trial.locator('#q20-load').click();await trial.getByRole('heading',{name:'本次試答結果'}).waitFor();
 await trial.getByText('閱讀 '+n+'／'+n+' · 聽力 '+n+'／'+n,{exact:true}).waitFor();await trial.getByText(/略過 0 題/).waitFor();
 a.deepEqual(unexpected,[]);a.deepEqual(errors,[]);console.log('PASS '+count+' independently from teacher login; actual playback and MediaRecorder decode; no skips or real writes.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
