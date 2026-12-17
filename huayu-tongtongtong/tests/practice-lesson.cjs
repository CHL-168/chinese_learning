const fs=require('fs'),{chromium}=require('playwright'),A=require('node:assert/strict');
// Run: node tests/source-lesson.cjs (Playwright plus Chromium; no network/API calls).
const path=require('node:path'),base=path.resolve(__dirname,'..');
const file=fs.readFileSync(process.argv[2]||path.join(base,'launch.html'),'utf8');
const idx=JSON.parse(fs.readFileSync(process.env.TBCL_INDEX||path.join(base,'data/tbcl-2026-index.json'),'utf8'));
const turns=['你想看書嗎？','我想去公園。','我們一起走吧。','好啊，你喜歡哪一種書？','故事書跟照片我都喜歡。','今天早上天氣好。','這裡可以坐嗎？','可以。','你想吃什麼？','我帶了麵包和水果。','謝謝！','明天再見。','再見！'];
const words='看書 公園 喜歡 故事書 照片 今天 早上 天氣 可以 帶 麵包 水果 謝謝 明天 再見 我們 一起 這裡'.split(' ');
const F=['【對話】',...turns.map((x,i)=>(i%2?'小青':'和光')+'：'+x),'---','【詞彙】','詞語 | 拼音 | 釋義',...words.map(w=>w+' | test | test'),'---','【語法點】','(一) V 起來','(二) 不但……而且……','(三) 對……有幫助','(四) 或者／還是'].join('\n');
const url='https://study.test/',cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
const wav=Buffer.alloc(844);wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
const uri='data:audio/wav;base64,'+wav.toString('base64');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
let calls=0,images=0;const page=await browser.newPage({viewport:{width:1250,height:900}}),errors=[];
page.setDefaultTimeout(5000);page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});page.on('dialog',d=>d.accept());
await page.route('**/*',async r=>{
 const a=r.request().url();if(a===url)return r.fulfill({body:file,contentType:'text/html; charset=utf-8'});
 if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
 let json={ok:true};
 if(a.endsWith('/huayu-teaching-draft')){
   const {phase:x}=r.request().postDataJSON();calls++;
   A.ok(x.instruction.includes('TBCL 第3級以下'));
   A.ok(x.instruction.length<=1600&&x.slots.every(v=>v.action.length<=400));
   if(x.id==='ppp-lex'||x.id==='ppp-form')A.match(x.instruction,/不能只列片語/);
   const grammarLines=[
    ['這個飯吃起來很香。','這杯茶喝起來很甜。'],
    ['這間店不但便宜，而且好吃。','這裡不但近，而且便宜。'],
    ['每天看書對學中文有幫助。','多說話對學中文有幫助。'],
    ['可以去公園或者看電影。','要買茶還是買水？']
   ];
   json={slides:x.slots.map((v,j)=>({slotId:v.id,title:'你要去嗎？'+x.id+j,body:'備課說明',studentTask:'你要去哪裡？'+j,questions:[{prompt:'你呢？',answer:'我去。'}],vocab:['我','你','他'],sceneDescription:'朋友們約好早上見面去公園一起聽音樂和唱歌'+j,lines:['我和你','你和他','他和我'].map((l,i)=>({zh:l+j,sp:x.id==='ppp-dialog'?i%2?'同學':'朋友':''})) })).map((slide,j)=>{
     const a=x.slots[j].action, lines=[],questions=[],vocab=[];
     if(x.id==='ppp-lex')for(const [,id,set] of a.matchAll(/\b(V\d+): 用([^,]+),/gu)){
      const words=set.split('、');if(words.length<3)continue;vocab.push(...words);
      lines.push({sp:id,zh:words[0]+'和'+words[1]+'是我今天看到的東西。'},{sp:id,zh:'我也想看看'+words.slice(2).join('和')+'。'});
     }
     if(x.id==='ppp-form')for(const [,id,n] of a.matchAll(/\b(G(\d+)): /gu)){
      for(const line of grammarLines[+n-1]||[])lines.push({sp:id,zh:line});
      questions.push({prompt:id+'重：星期天和朋友見面。｜你要怎麼說？',answer:'你要不要一起來？'},{prompt:id+'換：星期一和同學見面，你怎麼說？',answer:'一起來吧。'});
     }
     if(lines.length){slide.lines=lines;if(vocab.length)slide.vocab=vocab.slice(0,7);slide.questions=questions.length?questions:slide.questions}
     return slide;
    })};
 }
 if(a.includes('illustrat')||a.includes('image'))images++;
 

 if(a.endsWith('tbcl-2026-index.json'))json=idx;
 if(a.includes('/auth/v1/token'))json={access_token:'fixture'};
 if(a.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
 if(a.endsWith('_history'))json={classes:[],assignments:[],work:[]};
 if(a.endsWith('_class_links'))json={links:[]};
 if(a.endsWith('_snapshot_list'))json=[];
 return r.fulfill({json,headers:cors});
});
await page.goto(url);await page.locator('#who').fill('teacher@example.test');await page.locator('#pass').fill('fixture');await page.locator('#form button').click();await page.waitForSelector('#prep-steps',{state:'attached'});

const report=await page.evaluate(({F})=>{
 const goals=['安排活動','告訴朋友理由','換個時間'];
 unit={...unit,title:'測試',source:F,tbcl:'3',level:'A2',sourceChecked:true,goals,minutes:100,goal:goals[0],method:'溝通型',slides:[],study:[],exam:[]};
 const r=lessonSurvey(unit),v=practicePlans(r,'ppp-lex'),g=practicePlans(r,'ppp-form');
 const passed=lessonSurvey({sourceChecked:true,source:'【語法點】\n(一) 被\n門被人打開了。'});
 const p=practiceSlotRequests('ppp-form',[{id:'s1',action:'原先的活動'}],passed);
 const passkey=p.bySlot.get('s1')[0];
 const passive={lines:['我的東西被拿走了。','我的手機也被拿走了。'],scene:'下課後找不到東西。',again:'跟老師說東西怎麼了？',transfer:'回家發現手機不見了，跟家人說。'};
 if(practiceValidate(passkey,passive).length||!practiceValidate(passkey,{...passive,lines:['我的東西不見了。','我的手機也不見了。']}).length)throw Error('passive validation failed');
 syncHeader(true);sourceReview.checked=sourceReview.parts.map(()=>true);planOK=true;approveTBCL(true);renderItems();showStage('materials');drawDeck();
 return {v:v.length,g:g.length,vox:r.vocab.length,eligible:v.filter(p=>p.words.length>=3).length,ass:p.slots[0].action};
},{F});A.equal(report.g,4);A.equal(report.vox,18);A.match(report.ass,/被.*抱怨/);A.ok(report.eligible>0);
await page.selectOption('#source-scene-plan','0');await page.locator('#generate').click();
await page.waitForFunction(()=>!busy,null,{timeout:22000});
const got=await page.evaluate(()=>({n:unit.slides.length,minutes:unit.slides.reduce((a,s)=>a+s.lessonTiming.minutes,0),lex:Object.values(unit.slides.find(s=>s.sourceLesson&&lessonTrack(s)==='lex')?.lessonPractice||{}).length,form:Object.values(unit.slides.find(s=>s.sourceLesson&&lessonTrack(s)==='form')?.lessonPractice||{}).length,enabled:unit.slides.flatMap(s=>Object.values(s.lessonPractice||{})).some(x=>x.enabled),leak:unit.slides.some(s=>A(s.lines).some(l=>practiceGroupTag(l.sp))) }));
console.log('debug generation',got,await page.locator('#slide-plan-progress').textContent(),calls);A.equal(got.n,14);A.equal(got.minutes,100);A.equal(got.lex,report.eligible);A.equal(got.form,4);A.ok(!got.enabled&&!got.leak);A.equal(calls,4);A.equal(images,0);
const editor=page.locator('.book-practice-editor');A.equal(await page.locator('.book-practice').count(),0);
await editor.locator(':scope > summary').click();
const card=editor.locator(':scope > details').first();
await card.locator('summary').click();
const input=card.getByRole('textbox',{name:'例句（每行一句，2–3 句）'});
const original=await input.inputValue();A.ok(original.includes('\n'));
await input.fill('無關內容。');await card.getByRole('button',{name:'確認加入簡報'}).click();A.match(await card.getByRole('status').textContent(),/需 2–3 句/);
await input.fill(original);await card.getByRole('button',{name:'確認加入簡報'}).click();
A.equal(await page.locator('.book-practice').count(),1);A.match(await page.locator('.book-practice').textContent(),/不是課文原文/);
const draft=await page.evaluate(()=>{const d=JSON.parse(sessionStorage.getItem(prepUserKey)||'{}');return A(d.unit?.slides).flatMap(s=>Object.values(s.lessonPractice||{})).find(v=>v.enabled)?.lines||[]});
A.deepEqual(draft,original.split('\n'));
const html=await page.evaluate(()=>deckExport('測試',unit.slides,0));A.match(html,/延伸練習（不是課文原文）/);A.ok(!html.includes('教室私人備註'));
await editor.locator('button').filter({hasText:'從簡報隱藏'}).first().click();
A.equal(await page.locator('.book-practice').count(),0);
A.deepEqual(errors,[]);console.log({report,got,calls,images},'PASS: existing phase RPC, optional bounded practice, 新舊分離, 被 and four grammar forms, teacher edit & opt-in, & export.');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
