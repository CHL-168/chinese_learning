const fs=require('fs'),{chromium}=require('playwright'),A=require('node:assert/strict');
const {fixtureSlides}=require('./support/ppp-mock.cjs');
// Run: node tests/source-lesson.cjs (Playwright plus Chromium; no network/API calls).
const path=require('node:path'),base=path.resolve(__dirname,'..');
const file=fs.readFileSync(process.argv[2]||path.join(base,'launch.html'),'utf8');
const idx=JSON.parse(fs.readFileSync(process.env.TBCL_INDEX||path.join(base,'data/tbcl-2026-index.json'),'utf8'));
const turns=['你想看書嗎？','我想去公園。','我們一起走吧。','好啊，你喜歡哪一種書？','故事書跟照片我都喜歡。','今天早上天氣好。','這裡可以坐嗎？','可以。','你想吃什麼？','我帶了麵包和水果。','謝謝！','明天再見。','再見！'];
const words='看書 公園 喜歡 故事書 照片 今天 早上 天氣 可以 帶 麵包 水果 謝謝 明天 再見 我們 一起 這裡'.split(' ');
const F=['【對話】',...turns.map((x,i)=>(i%2?'小青':'和光')+'：'+x),'---','【詞彙】','詞語 | 拼音 | 釋義',...words.map(w=>w+' | test | test'),'---','【語法點】','(一) 想','(二) 一起','(三) 可以','(四) 都'].join('\n');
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
 if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,url))return;
 if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
 let json={ok:true};
 if(a.endsWith('/huayu-teaching-draft')){
   const {phase:x}=r.request().postDataJSON();calls++;
   A.ok(x.instruction.includes('TBCL 第3級以下'));
   json=fixtureSlides(r.request().postDataJSON(),{turns,words});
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
const report=await page.evaluate(async({F,uri})=>{
 const goals=['安排活動','告訴朋友理由','換個時間'];
 const slides=pppBlueprint('溝通型',100,goals).flatMap(x=>x.slots.map((a,j)=>({title:'我們去哪裡？',body:'教師私有',studentTask:'你想去哪裡？',sceneDescription:x.id,lessonTiming:{phaseId:x.id,minutes:a.minutes},questions:[{prompt:'你呢？',answer:'去學校。'}],lines:[{zh:'生成的文本'}]})));
 unit={...unit,title:'測試',source:F,tbcl:'3',level:'A2',sourceChecked:true,goals,minutes:100,goal:goals[0],method:'溝通型',slides,study:[],exam:[]};
 const before=JSON.stringify(unit.slides),old=slideMarkup(slides[0]).includes('book-lab'),r=lessonSurvey(unit),e=await lessonEvidence(unit);
 const over=[...e.idx.dict.values()].find(v=>v.level===5&&v.term.length>=2);
 const audit=lessonPromptAudit([{title:over.term+'龘'}],e);
 const names=lessonPromptAudit([{title:r.dialog[0].sp+'？'}],e);if(names.flagged.length||!names.names.length)throw Error('named reference failed');
 const passage=lessonSurvey({sourceChecked:true,source:'【篇章】\n我去公園。媽媽也去。後來我們回家了。'});
 const integrated=lessonSurvey({sourceChecked:true,source:'【課文】\n小青：今天好嗎？\n小明：我很好。\n---\n【語法點】\nV 起來：用來表示感覺。\n聽起來不錯。\n不但……而且……：連接兩件事。\n對……有幫助：一件事帶來益處。\n或者／還是：提供選擇。\n改編示例：不用列入。\n---\n【課後練習】\n新句型：不在語法區內。',study:[{reader:{grammar:['V 起來：內部備註','不但……而且……：內部備註','對……有幫助：內部備註','或者／還是：內部備註','不在原文：內部備註']}}]});
 if(integrated.grammar.length!==4||integrated.grammar.some(x=>/[：:]/u.test(x)))throw Error('grammar citation: '+integrated.grammar);
 const obscure=lessonSurvey({sourceChecked:true,source:'沒有分區的一段內容。'});if(!obscure.warn.length)throw Error('unclassified source passed');
 const same=JSON.stringify(unit.slides)===before;
 const gate=(()=>{try{lessonSurvey({sourceChecked:false,source:F});return false}catch{return true}})();
 const lesson=lessonPlanSlots(slides);
 const limits=['0','2','all'].map(k=>new Set(lessonLimitScenes(lesson,k).filter(x=>x.sceneDescription).map(x=>x.sceneDescription)).size);
 unit.study=[{prompt:'請聽',reader:{vocab:r.vocab,grammar:r.grammar,lines:r.dialog.map(l=>({...l,voice:uri}))}}];
 const noVoice=lessonVoices(unit,[{...r.dialog[0],sp:'不同人'}]).filter(Boolean).length;
 planOK=true;syncHeader(true);sourceReview.checked=sourceReview.parts.map(()=>true);renderItems();showStage('materials');drawDeck();
 return {counts:[r.vocab.length,r.grammar.length,r.dialog.length,r.text.length,passage.text.length],warnings:r.warn,windows:r.groups.map(g=>[g.words.length,g.context.length]),grouped:r.groups.flatMap(x=>x.words).length,example:r.grammar.map(x=>!!lessonExample(x,[...r.lines,...r.illustrations])),realIndex:e.idx.dict.size,flags:audit.flagged.length,over:audit.flagged[0]?.over.length,unknown:audit.flagged[0]?.unknown.length,old,same,gate,limits,noVoice,slideCount:lesson.length,minutes:lesson.reduce((t,x)=>t+x.lessonTiming.minutes,0)};
},{F,uri});console.log(report);A.deepEqual(report.counts,[18,4,13,0,3]);A.equal(report.grouped,18);A.ok(report.windows.some(([w,c])=>w>=3&&c>=2));A.ok(report.windows.every(([w,c])=>w<=4&&c<=3));A.ok(report.gate&&report.same&&!report.old&&!report.noVoice&&report.over&&report.unknown&&report.minutes===100);A.deepEqual(report.limits,[0,2,5]);
await page.locator('.book-audit summary').click();await page.locator('[data-book-check] button').click();
A.equal(await page.locator('#deck [data-book-word]').count(),18);
await page.locator('#start-classroom').click();
const dialog=page.locator('#classroom-presenter');
const mainTitle=dialog.locator('[data-slide-student-title]');await mainTitle.waitFor();
const authored=await mainTitle.textContent();
A.equal(await dialog.locator('.slide-student-action').isVisible(),false);
const vocabView=dialog.locator('[data-book-reader=lex]');
A.equal(await vocabView.locator('.book-tabs').isVisible(),false);
await vocabView.getByText('查看教材詞彙',{exact:true}).click();
await vocabView.getByRole('button',{name:'下一詞組',exact:true}).click();
A.match(await vocabView.locator('.book-tabs span').textContent(),/^2 /);
A.equal(await mainTitle.textContent(),authored);
await vocabView.getByRole('button',{name:'上一詞組',exact:true}).click();
const jump=async k=>{for(let i=0;i<18&&!await dialog.locator(k).count();i++)await dialog.locator('[data-class-next]').click()};
await jump('[data-book-pattern]');A.equal(await dialog.locator('[data-book-pattern]').count(),4);
const grammarView=dialog.locator('[data-book-reader=form]');
await grammarView.getByText('查看教材句型',{exact:true}).click();
A.equal(await grammarView.getByRole('button',{name:'下一句型',exact:true}).isVisible(),true);

await jump('[data-book=play]');A.equal(await dialog.locator('[data-book-line]').count(),13);A.equal(await dialog.locator('[data-book-line]:visible').count(),0);
await dialog.getByText('查看原文對話',{exact:true}).click();
await dialog.locator('[data-book=play]').click();await page.waitForFunction(()=>document.querySelector('#classroom-presenter .book-listen [role=status]')?.textContent==='播放完畢');
await dialog.locator('[data-book=read]').click();A.equal(await dialog.locator('[data-book-line]:visible').count(),4);await dialog.locator('[data-book=repeat]').first().click();
for(let i=0;i<3;i++)await dialog.locator('[data-book=next]').click();A.equal(await dialog.locator('[data-book-line]:visible').count(),1);
const html=await page.evaluate(()=>deckExport('測試',unit.slides,0));A.ok(!html.includes('教師私有'));const page2=await browser.newPage();page2.on('pageerror',e=>errors.push(e.message));await page2.route('**/*',r=>r.abort());await page2.setContent(html);
const exportedTitle=page2.locator('section:visible [data-slide-student-title]');
A.equal(await exportedTitle.isVisible(),true);
await page2.getByText('查看教材詞彙',{exact:true}).first().click();
await page2.getByRole('button',{name:'下一詞組',exact:true}).click();A.match(await page2.locator('.book-tabs span').first().textContent(),/^2 /);
await page.keyboard.press('Escape');
await page.evaluate(()=>{unit.tbclConfirmed=true;unit.slides=[];unit.sourceChecked=true;syncHeader(true);sourceReview.checked=sourceReview.parts.map(()=>true);planOK=true;approveTBCL(true);renderItems();showStage('materials');drawDeck()});
const planned=await page.evaluate(()=>slideMethodBlueprint(unit.method,unit.minutes,unit.goals));
await page.locator('#generate').click(); // Text generation is intentionally independent of images.
await page.waitForFunction(()=>!busy,null,{timeout:90000});const generated=await page.evaluate(()=>({n:unit.slides.length,h:unit.slides.filter(x=>x.sourceLesson).length,status:document.querySelector('#slide-plan-progress').textContent}));console.log('generation',calls,images,generated);A.equal(generated.n,planned.flatMap(x=>x.slots).length);A.equal(generated.h,new Set(planned.filter(x=>x.id!=='ppp-cando').map(x=>x.id)).size);A.equal(images,0);A.equal(calls,planned.filter(x=>x.id!=='ppp-cando').length);A.deepEqual(errors,[]);console.log('PASS: teacher entrance, opt-in, projection, audio 13/replay, export.');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
