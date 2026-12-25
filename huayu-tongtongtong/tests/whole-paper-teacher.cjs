const {chromium}=require('playwright'),a=require('node:assert/strict'),fs=require('node:fs');
const site='https://chl-168.github.io/chinese_learning/huayu-tongtongtong/launch.html', html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8');
const full=process.env.WEEKEND_FIXTURE&&fs.readFileSync(process.env.WEEKEND_FIXTURE,'utf8');
const source=full?full.split('\n').slice(5,18):['林同學：你們週末要去哪裡？','黃同學：我們要和家人去爬山。','林同學：你要搭車還是開車去？','黃同學：我想開車去。'];
const wav=Buffer.alloc(6444,128);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);const sample='data:audio/wav;base64,'+wav.toString('base64');
const mk=j=>{const type=j<9?'reading':j<18?'listening':'speaking';return {itemId:'fixture-'+j,type,tocflType:({reading:'a-read-comprehension',listening:'a-list-dialogue-text',speaking:'a-speak-answer'})[type],prompt:type==='listening'?'從對話找出第 '+(j+1)+' 項資訊。':'週末計畫第 '+(j+1)+' 道任務',stimulus:type==='listening'?source.slice(0,4).join('\n')+'\n測試講稿不可外露'+j:source[j%source.length],reason:'只在核對和交卷後看得到的解析'+j,options:type==='speaking'?[]:['爬山','休息','坐車','拍照'],answer:type==='speaking'?null:0,...(j===9?{audio:sample,gapEmbedded:true}:{})}};
const exam=Array.from({length:20},(_,j)=>mk(j));
const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST,OPTIONS','access-control-allow-headers':'*'};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const p=await b.newPage({viewport:{width:1050,height:800}});p.setDefaultTimeout(12000);const errors=[], unexpected=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.href===site)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(u.hostname!=='gwfgsooznfdhouzvyjnl.supabase.co')return r.fulfill({status:404,body:''});
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
  const path=u.pathname.split('/').pop();let j;
  if(path==='token')j={access_token:'teacher-fixture',user:{id:'00000000-0000-4000-8000-000000000001'}};
  else if(path.endsWith('_dashboard'))j={allowed:true,units:[],links:[],work:[],learners:[]};
  else if(path.endsWith('_history'))j={classes:[],assignments:[],work:[]};
  else if(path.endsWith('_class_links')||(path.endsWith('_item_review')&&q.postDataJSON()?.p_action==='teacher_summary'))j={ok:true,items:[],links:[]};
  else if(path.endsWith('_snapshot_list'))j=[];
  else if(path.endsWith('_library_archive'))j={ok:true,items:[]};
  else if(path.endsWith('_material_readiness'))j={ok:true,items:[]};
  else if(path.endsWith('_prep_drafts')||path.endsWith('_exam_draft')||path.endsWith('_study_draft')){const x=q.postDataJSON();if(x.p_action!=='read'&&x.p_action!=='load'&&x.p_action!=='list')unexpected.push(path+':'+x.p_action);j={ok:true,items:[]};}
  else{unexpected.push(path+':'+JSON.stringify(q.postDataJSON()));j={ok:true,items:[]};}
  return r.fulfill({headers,json:j});
 });
 // Safari-like missing ended notification plus a wedged first play promise.
 await p.addInitScript(()=>{const add=HTMLMediaElement.prototype.addEventListener,play=HTMLMediaElement.prototype.play;let calls=0;HTMLMediaElement.prototype.addEventListener=function(name,fn,...opts){if(this.id==='q20-audio'&&name==='ended')return;return add.call(this,name,fn,...opts)};HTMLMediaElement.prototype.play=function(){if(this.id==='q20-audio'&&++calls===1)return new Promise(()=>{});return play.call(this)};});
 await p.goto(site);await p.locator('#who').fill('teacher@fixture.test');await p.locator('#pass').fill('teacher-fixture');await p.getByRole('button',{name:'登入',exact:true}).click();await p.locator('#exam-edits').waitFor({state:'attached'});
 await p.evaluate(({exam,source})=>{unit={...unit,title:'週末計畫｜隔離驗收',source:source.join('\n'),sourceChecked:true,level:'A2',tbcl:'3',goals:['安排週末行程'],goal:'安排週末行程',examPaper:'half',exam};syncHeader(true);showStage('exam');renderItems();},{exam,source});
 a.equal(await p.getByText('查看華測會正式規格、縮編目標與支援範圍').count(),0);
 a.equal(await p.getByText(/^教學目標對照：/).count(),0);
 await p.getByRole('button',{name:'整卷檢視',exact:true}).click();
 const inspection=p.getByRole('dialog',{name:'整卷檢視'});await inspection.waitFor();
 await inspection.locator('summary').filter({hasText:/週末計畫第 1 道任務/}).click();
 await inspection.getByRole('button',{name:'編輯第 1 題',exact:true}).click();
 await inspection.getByRole('textbox',{name:'題幹',exact:true}).fill('修改後第一題：如何安排週末？');
 await inspection.getByRole('textbox',{name:'選項（一行一個）',exact:true}).fill('爬山\n休息\n搭車\n拍照');
 await inspection.getByRole('spinbutton',{name:'正確選項（從 1 起算）',exact:true}).fill('3');
 await inspection.getByRole('button',{name:'套用本題修改',exact:true}).click();
 await p.waitForFunction(()=>unit.exam[0].prompt==='修改後第一題：如何安排週末？');
 a.equal(await p.evaluate(()=>unit.exam.length),20);a.equal(await p.evaluate(()=>unit.exam[1].prompt),exam[1].prompt);
 a.equal(await p.evaluate(()=>unit.exam[0].answer),2);
 a.equal(await p.evaluate(()=>assessmentPendingChoice.has(unit.exam[0])),false);
 await inspection.getByRole('button',{name:'編輯第 1 題',exact:true}).click();
 await inspection.getByRole('textbox',{name:'題幹',exact:true}).fill('取消後不應寫入');
 await inspection.getByRole('button',{name:'取消修改'}).click();
 a.equal(await p.evaluate(()=>unit.exam[0].prompt),'修改後第一題：如何安排週末？');
 await inspection.getByRole('button',{name:/關閉/}).first().click();
 await p.getByRole('button',{name:'整卷試答（學生視角）',exact:true}).click();
 const trial=p.locator('dialog[open]').last();await trial.locator('#q20-start').waitFor();a.equal(await trial.locator('#q20-start').isEnabled(),true,'teacher must not be blocked by microphone preflight');
 await trial.locator('#q20-start').click();
 const step=i=>trial.locator('.step').getByText(new RegExp('第 '+i+'／20 題'));
 const answer=async(choice=0)=>{await trial.locator('[name=q20-choice][value="'+choice+'"]').check();await trial.locator('#q20-next').click();};
 for(let i=1;i<=9;i++){await step(i).waitFor();a.equal((await trial.textContent()).includes('只在核對和交卷後看得到的解析'),false);await answer(i===1?2:0);}
 await step(10).waitFor();a.equal((await trial.textContent()).includes('測試講稿不可外露'),false);
 a.equal(await trial.locator('#q20-answer-phase').isHidden(),true);
 await p.evaluate(()=>{const original=watchAssessmentAudio;window.watchAssessmentAudio=(...args)=>original(...args,{stallMs:800,intervalMs:50});});
 await trial.locator('#q20-play').click();await trial.getByText(/音檔未完整播放/).waitFor();a.equal(await trial.locator('#q20-next').isDisabled(),true);a.equal(await trial.locator('#q20-play').isEnabled(),true);await trial.locator('#q20-play').click();await p.waitForFunction(()=>document.querySelector('#q20-audio')?.currentTime>0);await p.waitForFunction(()=>document.querySelector('#q20-next')?.disabled===false);await trial.getByText('播放完畢，請選擇答案。',{exact:true}).waitFor();await answer();
 for(let i=11;i<=18;i++){await step(i).waitFor();a.equal((await trial.textContent()).includes('測試講稿不可外露'),false);await trial.locator('#q20-skip').click();}
 for(let i=19;i<=20;i++){await step(i).waitFor();await trial.locator('#q20-skip').click();}
 await trial.locator('#q20-submit').click();await trial.locator('#q20-load').click();await trial.getByRole('heading',{name:'本次試答結果'}).waitFor();
 await trial.getByText('閱讀 9／9 · 聽力 1／9',{exact:true}).waitFor();
 await trial.getByText(/略過 10 題/).waitFor();
 await trial.getByText('正確答案',{exact:true}).click();await trial.getByText(/我的答案：/).first().waitFor();a.equal((await trial.textContent()).includes('只在核對和交卷後看得到的解析'),false);
 a.deepEqual(unexpected,[]);a.deepEqual(errors,[]);console.log('PASS teacher dashboard login, direct edit, all 20 questions, actual audio playback, missing media and oral skips, no key/script exposed before feedback or writes.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
