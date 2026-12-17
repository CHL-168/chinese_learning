// Run with Playwright, Chromium and ffmpeg; all network calls are intercepted.
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(__dirname+'/../launch.html','utf8');
const vendor=fs.readFileSync(__dirname+'/../vendor/pinyin-pro-3.29.5.js');
const audio='data:audio/mpeg;base64,'+require('node:child_process').execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','sine=frequency=440:duration=0.5','-f','mp3','pipe:1']).toString('base64');
const title='週末計畫',goal='可以安排週末活動',source='小安：週末去哪裡？\n小林：我想去圖書館。';
const item={type:'listening',stimulus:source,prompt:'小林想去哪裡？',options:['公園','圖書館','車站'],answer:1,correct:1,reason:'不可朗讀解析'};
const course={title,source:source.repeat(4),sourceChecked:true,slides:[],study:[],exam:[item],goals:[goal],goal,minutes:50,level:'A2',tbcl:'3',method:'任務型'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const ctx=await browser.newContext({serviceWorkers:'block'}),calls=[],errors=[];
 const app='https://fixture.test',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
 let reject=false,approved;
 await ctx.route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url());
  if(u.origin===app)return r.fulfill(u.pathname.includes('/vendor/')?{body:vendor,contentType:'application/javascript'}:{body:html,contentType:'text/html;charset=UTF-8'});
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  if(q.method()==='OPTIONS')return r.fulfill({headers,status:204});
  const path=u.pathname.split('/').pop().replace('huayu_launch_','');
  if(path.includes('tts'))calls.push({path,body:q.postDataJSON(),authorization:q.headers().authorization});
  if(path==='huayu-assessment-tts'&&reject)return r.fulfill({status:429,headers,json:{error:'assessment_tts_teacher_limit'}});
  const json={
   token:{access_token:'mock-teacher'},dashboard:{allowed:true,units:[{id:'fixture',title}],learners:[],links:[],work:[]},
   history:{classes:[],assignments:[],work:[]},reload:course,
   'huayu-assessment-tts':{audio,provider:'openai',model:'gpt-realtime-2.1-mini'},
   'huayu-seat-access':{access_token:'mock-seat',refresh_token:'mock',activity:'9'.repeat(64)},
   open:{kind:'exam',title,items:[{type:item.type,prompt:item.prompt,options:item.options,audio:approved}]},
   attempts:{ok:true,current:{id:'fixture',number:1,step:1}},
   exam_forward:{ok:true,work_id:'fixture',done:false,total:1,next_index:0,ready:false}
  }[path]||{ok:true};
  return r.fulfill({headers,json});
 });
 const p=await ctx.newPage();p.setDefaultTimeout(4000);p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));
 await p.goto(app+'/#courses');await p.fill('#who','teacher@example.com');await p.fill('#pass','fake-password');await p.click('#form button');
 await p.getByRole('button',{name:'開啟課程',exact:true}).click();await p.getByRole('link',{name:/學習評量/}).click();
 await p.click('.exam-next-staff summary');
 const generate=p.getByRole('button',{name:'生成作答用聽力音檔'});
 await generate.click();
 const final=p.locator('[data-exam-final="track"]'),confirm=p.getByRole('button',{name:'已試聽，確認音檔符合本題'});
 await final.waitFor();assert(await confirm.isDisabled());
 assert.deepEqual(calls,[{path:'huayu-assessment-tts',authorization:'Bearer mock-teacher',body:{turns:[{text:'週末去哪裡？',voice:'female'},{text:'我想去圖書館。',voice:'male'}]}}]);
 await p.locator('.exam-next-student audio').evaluate(a=>a.play());
 await confirm.click();await confirm.waitFor({state:'hidden'});
 approved=await final.getAttribute('src');assert.equal(approved,audio);
 reject=true;await generate.click();await p.getByText(/本帳號已達 24 小時評量語音上限/).first().waitFor();
 assert.equal(await final.getAttribute('src'),approved);assert.equal(calls.length,2);
 await p.goto(app+'/launch.html#seat='+'a'.repeat(64));await p.fill('#seat-input','7');await p.click('#seat-entry-form button');
 await p.click('#begin');await p.click('#play-listen');
 await p.waitForFunction(()=>document.querySelector('#listen')?.ended);
 assert.equal(await p.getAttribute('#listen','src'),approved);
 assert.equal(calls.length,2);assert.deepEqual(errors,[]);console.log('PASS teacher synthesis, review, quota failure, fixed student playback');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
