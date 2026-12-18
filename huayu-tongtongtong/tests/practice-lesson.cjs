const fs=require('fs'),{chromium}=require('playwright'),A=require('node:assert/strict');
// Run: node tests/practice-lesson.cjs (Playwright plus Chromium; no network/API calls).
const path=require('node:path'),base=path.resolve(__dirname,'..');
const file=fs.readFileSync(process.argv[2]||path.join(base,'launch.html'),'utf8');
const idx=JSON.parse(fs.readFileSync(process.env.TBCL_INDEX||path.join(base,'data/tbcl-2026-index.json'),'utf8'));
const turns=['你想看書嗎？','我想去公園。','我們一起走吧。','好啊，你喜歡哪一種書？','故事書跟照片我都喜歡。','今天早上天氣好。','這裡可以坐嗎？','可以。','你想吃什麼？','我帶了麵包和水果。','謝謝！','明天再見。','再見！'];
const words='看書 公園 喜歡 故事書 照片 今天 早上 天氣 可以 帶 麵包 水果 謝謝 明天 再見 我們 一起 這裡'.split(' ');
const F=['【對話】',...turns.map((x,i)=>(i%2?'小青':'和光')+'：'+x),'---','【詞彙】','詞語 | 拼音 | 釋義',...words.map(w=>w+' | test | test'),'---','【語法點】','(一) V 起來','(二) 不但……而且……','(三) 對……有幫助','(四) 或者／還是'].join('\n');
const vm=require('node:vm'),code=fs.readFileSync(process.env.TEACHING_EDGE||path.join(base,'supabase/functions/huayu-teaching-draft/index.ts'),'utf8').replace(/^export\s+/gm,'');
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
   const body=r.request().postDataJSON(), x=body.phase;calls++;A.ok(x.instruction.length<=1600&&x.slots.every(v=>v.action.length<=400));
   if(x.id==='contextual-practice'){
    A.match(x.instruction,/每個指定活動 ID 是獨立延伸練習/);A.match(x.instruction,/每一句都要實際出現指定構式.*練習提問只放 questions/);
    const stage=vm.runInNewContext(code+'\n;readInput(input)',{input:body,Deno:{serve:()=>{}}});
    A.equal(stage.phase.slots.length,x.slots.length);
    const bySlot={};
    const grammarLines=[
     ['這個飯吃起來很香。','這杯茶喝起來很甜。'],
     ['這間店不但便宜，而且好吃。','這裡不但近，而且便宜。'],
     ['每天看書對學中文有幫助。','多說話對學中文有幫助。'],
     ['可以去公園或者看電影。','要買茶還是買水？']
    ];
    for(const slot of x.slots){
     let lines=[],g=slot.id.match(/-g(\d+)$/);
     if(g){lines=+g[1]===1&&[6,7].includes(calls)?['今天下雨。','我想喝茶。']:grammarLines[+g[1]-1]||[];if(+g[1]===4)A.match(slot.action,/「或者」陳述可選.*「還是」提問/);}
     else{const targets=slot.action.split('：')[0].split('、');lines=[targets[0]+'和'+targets[1]+'是我今天看到的東西。','我也想看看'+targets.slice(2).join('和')+'。'];}
     bySlot[slot.id]={title:'你想去哪裡？',body:'教師用說明',studentTask:'星期天和朋友見面，告訴他你想做什麼。',sceneDescription:'兩個朋友走進公園的黑白線條圖',lines:lines.map(zh=>({zh,sp:'',tr:'',py:''})),questions:[{prompt:'你想跟朋友說什麼？',answer:'我想一起去。'},{prompt:'跟另一個朋友說你要做什麼？',answer:'我想去公園。'}]};
    }
    json=vm.runInNewContext(code+'\n;shapeOutput(raw, req)',{raw:{slidesBySlot:bySlot},req:stage,Deno:{serve:()=>{}}});
    A.equal(json.slides.length,x.slots.length);
   }else{
    A.ok(x.instruction.includes('TBCL 第3級以下'));
    json={slides:x.slots.map((v,j)=>({slotId:v.id,title:'你要去嗎？'+x.id+j,body:'備課說明',studentTask:'你要去哪裡？'+j,questions:[{prompt:'你呢？',answer:'我去。'}],vocab:['我','你','他'],sceneDescription:'朋友們約好早上見面去公園一起聽音樂和唱歌'+j,lines:['我和你','你和他','他和我'].map((l,i)=>({zh:l+j,sp:x.id==='ppp-dialog'?i%2?'同學':'朋友':''}))}))};
   }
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
 const p=practiceRequest({...unit,source:'【語法點】\n(一) 被\n門被人打開了。'},practicePlans(passed,'ppp-form'));
 const passkey=p.rows[0];
 const passive={lines:['我的東西被拿走了。','我的手機也被拿走了。'],scene:'下課後找不到東西。',again:'跟老師說東西怎麼了？',transfer:'回家發現手機不見了，跟家人說。'};
 if(practiceValidate(passkey,passive).length||!practiceValidate(passkey,{...passive,lines:['我的東西不見了。','我的手機也不見了。']}).length)throw Error('passive validation failed');
 for(const label of ['或者／還是','或者/還是']){
  const either={...passive,lines:['我們可以喝茶或者喝果汁。','你想喝茶還是果汁？']};
  if(practiceValidate({pattern:label},either).length)throw Error('natural contrast rejected: '+label);
  const same={...either,lines:['我們可以喝茶或者喝果汁。','我們可以坐車或者走路。']};
  if(!practiceValidate({pattern:label},same).some(error=>error.includes('缺少：還是')))throw Error('one-sided contrast accepted');
  if(!lessonExample(label,[{zh:'你想喝茶還是果汁？'}]))throw Error('anchor for second alternative not found');
  if(!practiceValidate({pattern:label},{...either,lines:[...either.lines,'你要喝嗎？']}).some(error=>error.includes('每個例句')))throw Error('generic prompt incorrectly counted as example');
 }
 if(practiceAlternatives('爸爸／爸').length)throw Error('orthographic variants are not a contrast');
 syncHeader(true);sourceReview.checked=sourceReview.parts.map(()=>true);planOK=true;$('approval').checked=true;approveTBCL(true);renderItems();showStage('materials');drawDeck();
 return {v:v.length,g:g.length,vox:r.vocab.length,eligible:v.filter(p=>p.words.length>=3).length,ass:p.body.phase.slots[0].action};
},{F});A.equal(report.g,4);A.equal(report.vox,18);A.match(report.ass,/被.*抱怨/);A.ok(report.eligible>0);
await page.locator('#generate').click(); // Text generation is intentionally independent of images.
await page.waitForFunction(()=>!busy,null,{timeout:22000});
const got=await page.evaluate(()=>({n:unit.slides.length,minutes:unit.slides.reduce((a,s)=>a+s.lessonTiming.minutes,0),lex:Object.values(unit.slides.find(s=>s.sourceLesson&&lessonTrack(s)==='lex')?.lessonPractice||{}).length,form:Object.values(unit.slides.find(s=>s.sourceLesson&&lessonTrack(s)==='form')?.lessonPractice||{}).length,enabled:unit.slides.flatMap(s=>Object.values(s.lessonPractice||{})).some(x=>x.enabled),leak:unit.slides.some(s=>A(s.lines).some(l=>/^[VG]\d+$/.test(l.sp))) }));
A.equal(got.n,14);A.equal(got.minutes,100);A.equal(got.lex,0);A.equal(got.form,0);A.ok(!got.enabled&&!got.leak);A.equal(calls,4);A.equal(images,0);
const editor=page.locator('.book-practice-editor');A.equal(await page.locator('.book-practice').count(),0);
await editor.locator(':scope > summary').click();
const manual=editor.locator(':scope > details').last();await manual.locator(':scope > summary').click();await manual.getByRole('textbox',{name:'例句（每行一句，2–3 句）'}).fill('保留未存的教師草稿。');await manual.getByRole('button',{name:'儲存練習草稿'}).click();
await editor.getByRole('button',{name:'生成這一階段的延伸練習'}).click();
await page.waitForFunction(()=>!busy,null,{timeout:7000});A.equal(calls,5);A.equal(images,0);A.match(await editor.locator(':scope > [role=status]').textContent(),/已帶入.+通過格式檢查/);A.equal(await page.locator('.book-practice').count(),0);
if(!await manual.evaluate(el=>el.open))await manual.locator(':scope > summary').click();
A.equal(await manual.getByRole('textbox',{name:'例句（每行一句，2–3 句）'}).inputValue(),'保留未存的教師草稿。');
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
await page.evaluate(()=>{deckIndex=unit.slides.findIndex(s=>s.sourceLesson&&lessonTrack(s)==='form');drawDeck()});
await editor.locator(':scope > summary').click();await editor.getByRole('button',{name:'生成這一階段的延伸練習'}).click();
await page.waitForFunction(()=>!busy,null,{timeout:7000});A.equal(calls,6);A.equal(images,0);
const four=await page.evaluate(()=>Object.values(unit.slides[deckIndex].lessonPractice||{}).length);
A.equal(four,4);
await editor.getByRole('button',{name:'生成這一階段的延伸練習'}).click();
A.match(await editor.locator(':scope > [role=status]').textContent(),/沒有可自動補齊的空白組/);A.equal(calls,6);
const groups=editor.locator(':scope > details');
const g0=groups.first(),g1=groups.nth(1);
await g0.locator('summary').click();await g1.locator('summary').click();
const g1input=g1.getByRole('textbox',{name:'例句（每行一句，2–3 句）'}), manualLine='正在手動改第 2 組，不能被重試覆蓋。';
await g1input.fill(manualLine);
await g0.getByRole('button',{name:'只重試這組'}).click();await page.waitForFunction(()=>!busy,null,{timeout:7000});
A.equal(calls,7);A.equal(await g1input.inputValue(),manualLine);
A.match(await editor.locator(':scope > [role=status]').textContent(),/已帶入 0／1 組，0 組通過格式檢查/);
A.match(await g0.getByText('重試仍未通過格式檢查，原草稿已保留。').textContent(),/原草稿已保留/);
await g0.getByRole('button',{name:'只重試這組'}).click();await page.waitForFunction(()=>!busy,null,{timeout:7000});
A.equal(calls,8);A.equal(await g1input.inputValue(),manualLine);
A.match(await editor.locator(':scope > [role=status]').textContent(),/已帶入 1／1 組，1 組通過格式檢查/);
A.deepEqual(errors,[]);console.log({report,got,calls,images},'PASS: existing phase RPC, optional bounded practice, 新舊分離, 被 and four grammar forms, teacher edit & opt-in, & export.');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
