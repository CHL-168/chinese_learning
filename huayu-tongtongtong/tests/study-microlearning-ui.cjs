const {advanceTo,checkSource}=require('./fixture-study-screens.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),app='https://micro-learning.test/launch.html',html=fs.readFileSync(path.join(root,'launch.html'),'utf8'),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const pic='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/RicAAAAASUVORK5CYII=';
const lines=[{sp:'小明',zh:'你要搭公車還是走路？'},{sp:'小美',zh:'我想搭公車，因為比較方便。'},{sp:'小明',zh:'下雨可以搭公車或者等一等。'},{zh:'首先，圖書館離車站很近。'},{zh:'其次，搭公車很方便。'},{zh:'因此，我們可以搭公車去圖書館。'}];
const vocab=[{w:'方便',py:'fāngbiàn',tr:'convenient',gloss:{context:lines[1].zh,values:{en:'convenient',ja:'便利な',vi:'tiện lợi',id:'praktis'}}},{w:'公車',py:'gōngchē',tr:'bus'},{w:'圖書館',py:'túshūguǎn',tr:'library'}];
const plan=[
 {id:'lex-1',kind:'vocabulary',title:'公車、方便',words:['公車','方便'],lineIndices:[0,1,2,4,5],examples:['搭公車很方便。','我每天搭公車。','搭公車可以到車站。'],slidePages:[1,2],minutes:4,practicePrompt:'你怎麼去圖書館？'},
 {id:'struct-1',kind:'structure',title:'或者／還是',pattern:'或者／還是',lineIndices:[0,2],examples:[lines[0].zh,lines[2].zh],slidePages:[3,4],minutes:4,practicePrompt:'你怎麼去圖書館？'},
 {id:'dialog-1',kind:'dialogue',title:'交通問答',lineIndices:[0,1,2],slidePages:[5],minutes:4,practicePrompt:'你怎麼跟朋友確認交通？'},
 {id:'text-1',kind:'text',title:'圖書館交通',lineIndices:[3,4,5],slidePages:[6],minutes:4,practicePrompt:'為什麼搭公車？'},
 {id:'text-2',kind:'text',title:'換個觀點',lineIndices:[3,4,5],slidePages:[7],minutes:4,practicePrompt:'你怎麼看這個安排？'}
];
const items=plan.map((g,i)=>({studyCoverageId:g.id,prompt:g.practicePrompt,example:['我想搭公車。','你要搭公車還是走路？','你要怎麼去？','其次，搭公車很方便。','我覺得交通容易。'][i],stimulus:i===0?'搭公車去圖書館很方便。':'',hint:'先回看本段教材',material:{focus:'用華語完成本段任務。',practice:'先自己回答。',transfer:'課堂延伸情境：換成朋友要去公園，你怎麼說？'},media:{imageId:i===0?'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa':''}}));
const sample={kind:'study',title:'一起去圖書館',level:'A2',goals:['確認交通及安排'],reader:{lines,vocab,grammar:['或者／還是'],learningPlan:plan},items};
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 for(const size of [{width:390,height:844},{width:820,height:1180},{width:1180,height:820},{width:1440,height:900}]){
 const p=await b.newPage({viewport:size}),errors=[],ai=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});if(u.pathname.includes('/functions/'))ai.push(u.pathname);return r.fulfill({headers:cors,json:{ok:true,items:[]}})});
 await p.goto(app);
 const report=await p.evaluate(d=>{const m=buildHuayuJourney(d);return {groups:m.sections.map(s=>[s.id,s.blocks.length]),ids:m.sections.flatMap(s=>s.blocks.map(v=>[v.id,v.practiceIndex])),vocab:m.sections[0].blocks[0],form:m.sections[1].blocks[0],gap:m.sections[2].blocks[0].gap,text:m.sections[3].blocks.map(b=>({check:b.check||null,evidence:b.evidencePick.length,organizer:b.organizer}))}},sample);
 assert.deepEqual(report.groups,[['vocabulary',1],['structure',1],['dialogue',1],['text',2]]);
 assert.deepEqual(report.ids.map(x=>x[1]),[0,1,2,3,4]);assert.equal(report.vocab.lines.length,2);assert.equal(report.vocab.allLines.length,5);assert.equal(report.vocab.examples.length,3);
 assert.equal(report.form.check.options[report.form.check.correct],lines[0].zh);assert.equal(report.gap.reply.zh,lines[1].zh);assert.equal(report.text[0].check.options[report.text[0].check.correct],lines[4].zh);assert.equal(report.text[1].check,null);assert.equal(report.text[1].evidence,3);
 const guard=await p.evaluate(d=>{const withoutIds={...d,items:d.items.map(({studyCoverageId,...v})=>v)},m=buildHuayuJourney(withoutIds);return {unbound:m.sections.slice(0,2).map(s=>s.blocks[0].practiceIndex??null),unknown:studyMicroConstructionCheck('未確認的構式',['搭公車很方便。'],'搭公車。','A'),ambiguous:studyMicroSourceCheck([{zh:'搭公車非常方便又快速。',index:0},{zh:'搭公車非常方便又快速。',index:1}],{example:'搭公車非常方便又快速。',prompt:'為什麼？'},'B')}},sample);
 assert.deepEqual(guard,{unbound:[null,null],unknown:null,ambiguous:null});
 assert(report.text[0].organizer.some(x=>x.marker==='因此'));
 // Mount the exact learner journey with an in-memory progress harness. Existing
 // learner login/server persistence is covered by study-learning-browser.
 await p.evaluate(({d,pic})=>{const host=document.createElement('div');host.id='micro-test';document.body.replaceChildren(host);window.microStates=[];window.microPractice=[];window.microScene=[];mountHuayuJourney(host,buildHuayuJourney(d),{onState:s=>microStates.push(s),onPractice:i=>microPractice.push(i),onScene:async i=>{microScene.push(i);return pic;}})}, {d:sample,pic});
 const h=p.locator('#micro-test');await h.locator('[data-journey-module=vocabulary]').click();
 assert.equal(await h.locator('.j-step-reading').first().locator('li').count(),2);assert.equal(await h.getByText('本組其餘教材原句',{exact:true}).count(),0);assert.equal(await h.locator('.j-screen:not([hidden])').count(),1);const frame=()=>h.locator('.j-step-dialog').boundingBox();const firstFrame=await frame();assert.equal(Math.round(firstFrame.height),size.height);assert.equal(Math.round(firstFrame.width),size.width);
 await h.locator('.j-micro-scene img').waitFor({state:'attached'});await advanceTo(h,h.locator('.j-micro-scene img'));assert.deepEqual(await p.evaluate(()=>microScene),[0]);await advanceTo(h,h.locator('[data-journey-keyword=方便]'));
 const word=h.locator('[data-journey-keyword=方便]');await h.locator('[data-journey-pinyin]').click();assert.equal(await word.locator('xpath=..').locator('.j-py').isVisible(),true);
 for(const [lang,value] of [['en','convenient'],['ja','便利な'],['vi','tiện lợi'],['id','praktis']]){await h.getByLabel('詞義語言').selectOption(lang);await word.click();assert.match(await word.locator('xpath=following-sibling::*[1]').innerText(),new RegExp(value));await word.click();}
 assert.equal(await h.locator('[data-journey-screen=practice]:visible').count(),0);await h.locator('[data-journey-examples-open]').click();assert.equal(await h.locator('[data-study-reference-examples] li').count(),3);await h.locator('[data-journey-reference-back]').click();await checkSource(h,lines.length);
 await advanceTo(h,h.getByText('自己答完，再看參考說法',{exact:true}));await h.getByText('自己答完，再看參考說法',{exact:true}).click();assert.equal(await h.locator('.j-screen:not([hidden])').getByText('我想搭公車。',{exact:true}).isVisible(),true);
 const beforeStep=await h.locator('.j-screen:not([hidden])').getAttribute('data-journey-screen-index');await h.locator('[data-journey-screen-prev]').click();await h.locator('[data-journey-screen-next]').click();assert.equal(await h.locator('.j-screen:not([hidden])').getAttribute('data-journey-screen-index'),beforeStep);assert.equal(await h.locator('.j-screen:not([hidden])').getByText('我想搭公車。',{exact:true}).isVisible(),true);assert.deepEqual(await frame(),firstFrame);await h.locator('[data-journey-practice="0"]').first().click();assert.deepEqual(await p.evaluate(()=>microPractice),[0]);
 await h.locator('[data-journey-home]').first().click();await h.locator('[data-journey-module=structure]').click();let correct=h.locator('[data-journey-option="'+report.form.check.correct+'"]');await advanceTo(h,correct);await correct.click();assert.match(await h.locator('.j-feedback').first().innerText(),/答對了/);assert((await p.evaluate(()=>microStates.at(-1).checked)).includes('structure/0'));await h.locator('[data-journey-phase=feedback]').click();assert.equal(await h.locator('.j-screen:not([hidden])').getAttribute('data-journey-screen'),'feedback');assert.match(await h.locator('.j-screen:not([hidden])').innerText(),/本段理解題已答對/);await h.locator('[data-journey-phase=practice]').click();assert.equal(await correct.isVisible(),true);assert.equal(await correct.getAttribute('aria-pressed'),'true');
 await h.locator('[data-journey-home]').first().click();await h.locator('[data-journey-module=dialogue]').click();const gap=h.locator('[aria-label="模擬對話"]');await advanceTo(h,gap);assert.equal(await gap.locator('.j-reading').isVisible(),false);await gap.locator('summary').click();assert.equal(await gap.locator('.j-reading').isVisible(),true);assert.equal(await gap.locator('.guide-sentence-zh').evaluate(e=>{const c=e.cloneNode(true);c.querySelectorAll('[data-aid]').forEach(x=>x.remove());return c.textContent;}),lines[1].zh);
 await h.locator('[data-journey-home]').first().click();await h.locator('[data-journey-module=text]').click();await advanceTo(h,h.locator('[data-journey-option="'+report.text[0].check.correct+'"]'));await h.locator('[data-journey-option="'+report.text[0].check.correct+'"]').click();assert.match(await h.locator('.j-feedback').first().innerText(),/答對了/);
 await advanceTo(h,h.locator('[data-journey-complete]'));await h.locator('[data-journey-screen-next]').click();const evidence=h.locator('[aria-label="原文線索"]');await advanceTo(h,evidence);await evidence.locator('[data-journey-evidence]').first().click();assert.match(await evidence.locator('.j-feedback').innerText(),/已選 1 句/);assert.equal(await h.locator('[data-journey-option]').count(),0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.deepEqual(errors,[]);assert.deepEqual(ai,[]);
 if(process.env.HUAYU_MICRO_SCREENSHOTS&&size.width===820){await h.locator('[data-journey-home]').first().click();await h.locator('[data-journey-module=structure]').click();await p.screenshot({path:process.env.HUAYU_MICRO_SCREENSHOTS,fullPage:false});if(process.env.HUAYU_PAGED_SHOTS){await h.locator('[data-journey-phase=practice]').click();await p.screenshot({path:process.env.HUAYU_PAGED_SHOTS+'/02-practice.png'});await h.locator('[data-journey-option="'+report.form.check.correct+'"]').click();await h.locator('[data-journey-phase=feedback]').click();await p.screenshot({path:process.env.HUAYU_PAGED_SHOTS+'/03-feedback.png'});}}
 // Traverse every actual screen of a mixed lesson with a long original worksheet.
 // No real media or provider call; render real practice controls and realistic image dimensions.
 const paged=await p.evaluate(async d=>{const worksheet=Array.from({length:11},(_,i)=>('第'+(i+1)+'項：請依據課文的資訊，和同伴討論在下雨時的交通安排、行程與理由。')).join('\n');const longTask={id:'task-long',kind:'task',title:'交通安排任務',lineIndices:[],sourcePractice:[worksheet],slidePages:[8],practicePrompt:'你會怎麼安排？',minutes:4};const x={...d,reader:{...d.reader,learningPlan:[...d.reader.learningPlan,longTask]},items:[...d.items,{studyCoverageId:longTask.id,prompt:longTask.practicePrompt,example:'我會先問朋友。',material:{transfer:'如果下雨，你怎麼安排？'}}]};const model=buildHuayuJourney(x),host=document.createElement('div');document.body.replaceChildren(host);let total=0,bad=[],pieces=[],note=false;for(const sec of model.sections)for(const [idx,block] of sec.blocks.entries()){mountHuayuJourney(host,model,{initialState:{sectionId:sec.id,blockIndex:idx,showHome:false},startAtBookmark:true,practiceSection:(box,scope)=>studyReaderPractice(box,x.reader,x.reader.lines,{scope}),onScene:async()=> 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22640%22 height=%22480%22%3E%3Crect width=%22640%22 height=%22480%22 fill=%22%23e8f0e9%22/%3E%3C/svg%3E'});await new Promise(r=>requestAnimationFrame(r));const dialog=host.querySelector('.j-step-dialog'),screens=[...dialog.querySelectorAll('[data-journey-screen]')];for(let i=0;i<screens.length;i++){const active=screens.filter(n=>!n.hidden);const stage=dialog.querySelector('.j-step-main'),foot=dialog.querySelector('.j-step-footer').getBoundingClientRect();if(active.length!==1||foot.bottom>innerHeight+1||stage.scrollHeight-stage.clientHeight>2)bad.push({section:sec.id,idx,i,label:active[0]?.dataset.screenTitle,overflow:stage.scrollHeight-stage.clientHeight});if(sec.id==='task'&&active[0]?.dataset.screenTitle.startsWith('原教材練習')){pieces.push(active[0].querySelector('.j-immediate > p')?.textContent||'');const area=active[0].querySelector('textarea');if(area){area.value='我的答案';area.dispatchEvent(new Event('input'));dialog.querySelector('[data-journey-screen-prev]').click();dialog.querySelector('[data-journey-screen-next]').click();note=area.value==='我的答案';}}total++;if(i<screens.length-1)dialog.querySelector('[data-journey-screen-next]').click();}dialog.close();}return{total,bad,worksheetPreserved:pieces.join('')===worksheet,note};},sample);
 assert(paged.total>20);assert.deepEqual(paged.bad,[]);assert.equal(paged.worksheetPreserved,true);assert.equal(paged.note,true);
 if(process.env.HUAYU_B1_MICRO_FIXTURE&&size.width===820){const u=JSON.parse(fs.readFileSync(process.env.HUAYU_B1_MICRO_FIXTURE,'utf8')).unit,teacher={kind:'study',title:u.title,level:u.level,goals:u.goals,reader:u.study[0].reader,items:u.study};const real=await p.evaluate(d=>{const m=buildHuayuJourney(d);return {groups:m.sections.map(s=>[s.id,s.blocks.length]),linked:m.sections.flatMap(s=>s.blocks).filter(b=>Number.isInteger(b.practiceIndex)).length,full:m.original.length,terms:m.vocabulary.length,grammarChecks:m.sections.find(s=>s.id==='structure').blocks.filter(b=>b.check).length,textChecks:m.sections.find(s=>s.id==='text').blocks.filter(b=>b.check).length,textEvidence:m.sections.find(s=>s.id==='text').blocks.filter(b=>b.evidencePick.length).length,transfer:m.sections.flatMap(s=>s.blocks).filter(b=>b.transferPrompt).length,sourcePractice:m.sections.flatMap(s=>s.blocks).reduce((n,b)=>n+b.sourcePractice.length,0),vocabFocusMax:Math.max(...m.sections.find(s=>s.id==='vocabulary').blocks.map(b=>b.lines.length))}},teacher);
 assert.deepEqual(real.groups,[['vocabulary',9],['structure',8],['text',4],['task',11]]);assert.equal(real.linked,32);assert.equal(real.full,12);assert.equal(real.terms,31);assert.equal(real.grammarChecks,8);assert.equal(real.textChecks+real.textEvidence,4);assert.equal(real.transfer,32);assert(real.vocabFocusMax<=2);console.log('Private B1 counts:',JSON.stringify(real));}
 // Direct practice entry uses same categories and skips learning pages; a stored
 // group ID still resolves to the original formal exercise index.
 await p.goto(app);await p.evaluate(d=>student(d,{preview:true,onClose:()=>{}}),sample);
 await p.locator('[data-study-mode=practice]').click();
 const actual=p.locator('#study-journey');assert.equal(await actual.getByText('今天想學多久？',{exact:true}).count(),0);
 assert.equal(await actual.locator('[data-journey-module=dialogue]').count(),1);
 await actual.locator('[data-journey-module=vocabulary]').click();
 assert.equal(await actual.locator('.j-screen:not([hidden])').getAttribute('data-journey-screen'),'practice');
 assert.equal(await actual.locator('.j-step-top [data-journey-pinyin]').isVisible(),false);
 assert.equal(await actual.locator('[data-journey-screen-next]').textContent(),'下頁');
 const drill=actual.locator('.j-screen:not([hidden]) .study-practice');
 if(await drill.count()){
  assert.equal(await actual.locator('[data-journey-screen-next]').textContent(),'下頁');
  assert.equal(await drill.getByRole('button',{name:'上一題',exact:true}).isDisabled(),true);
  const card=await drill.locator('h3').textContent();
  await drill.getByRole('button',{name:'下一題',exact:true}).click();
  assert.notEqual(await drill.locator('h3').textContent(),card);
  await drill.getByRole('button',{name:'上一題',exact:true}).click();
  assert.equal(await drill.locator('h3').textContent(),card);
 }
 await advanceTo(actual,actual.locator('[data-journey-practice="0"]'));await actual.locator('[data-journey-practice="0"]').first().click();
 await p.locator('#study-inline-question').waitFor();assert.equal(await p.locator('#study-inline-question').textContent(),sample.items[0].prompt);
 assert.equal(await p.locator('.study-category-links button').count(),5);
 assert.equal(await p.locator('.study-question-list button').count(),1);
 assert.match(await p.locator('[data-study-practice-content] .step').textContent(),/詞彙.*1／1/);
 assert.equal(await p.locator('[data-study-question-phase=context]').isVisible(),false);
 await p.getByRole('button',{name:'情境與示範',exact:true}).click();assert.equal(await p.locator('[data-study-question-phase=context]').isVisible(),true);assert.equal(await p.locator('[data-study-question-phase=answer]').isVisible(),false);
 await p.getByRole('button',{name:'作答',exact:true}).click();await p.getByRole('button',{name:'打字作答',exact:true}).click();await p.locator('#study-written').fill('我的測試作答');
 await p.getByRole('button',{name:'全螢幕專注',exact:true}).click();assert.equal(await p.locator('.card[data-focus-active]').count(),1);
 const focused=await p.evaluate(()=>{const c=document.querySelector('[data-study-practice-content]'),footer=c.querySelector('.study-question-footer').getBoundingClientRect();return{overflow:c.scrollHeight-c.clientHeight,footer:footer.bottom,viewport:innerHeight};});assert(focused.footer<=focused.viewport+1);assert(focused.overflow<=2,JSON.stringify(focused));assert.equal(await p.locator('#study-written').inputValue(),'我的測試作答');
 await p.getByRole('button',{name:'退出全螢幕',exact:true}).click();assert.equal(await p.locator('#study-written').inputValue(),'我的測試作答');

 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
 assert.deepEqual(errors,[]);assert.deepEqual(ai,[]);
 if(process.env.HUAYU_B1_SCREEN_DIR&&process.env.HUAYU_B1_MICRO_FIXTURE&&[390,1440].includes(size.width)){
 const u=JSON.parse(fs.readFileSync(process.env.HUAYU_B1_MICRO_FIXTURE,'utf8')).unit,teacher={kind:'study',title:u.title,level:u.level,goals:u.goals,reader:u.study[0].reader,items:u.study};
 await p.evaluate(d=>student(d,{preview:true,onClose:()=>{}}),teacher);await p.locator('[data-study-mode=practice]').click();await p.screenshot({path:process.env.HUAYU_B1_SCREEN_DIR+'/b1-'+size.width+'-category.png'});
 const h=p.locator('#study-journey');await h.locator('[data-journey-module=vocabulary]').click();assert.equal(await h.locator('.j-screen:not([hidden])').getAttribute('data-journey-screen'),'practice');
 assert.equal(await h.locator('.j-step-top [data-journey-pinyin]').isVisible(),false);await p.screenshot({path:process.env.HUAYU_B1_SCREEN_DIR+'/b1-'+size.width+'-practice.png'});
 await advanceTo(h,h.locator('[data-journey-practice="0"]'));await h.locator('[data-journey-practice="0"]').first().click();await p.locator('#study-inline-question').waitFor();
 await p.getByRole('button',{name:'全螢幕專注',exact:true}).click();await p.screenshot({path:process.env.HUAYU_B1_SCREEN_DIR+'/b1-'+size.width+'-formal-focus.png'});
 const b1Focus=await p.evaluate(()=>{const c=document.querySelector('[data-study-practice-content]'),f=c.querySelector('.study-question-footer').getBoundingClientRect();return{overflow:c.scrollHeight-c.clientHeight,footer:f.bottom,viewport:innerHeight}});assert(b1Focus.footer<=b1Focus.viewport+1);assert(b1Focus.overflow<=2,JSON.stringify(b1Focus));console.log('B1 formal focus '+size.width+': '+JSON.stringify(b1Focus));

 }
 await p.close();
 }
 console.log('PASS microlearning: exact identity, two-line focus with complete source, four languages and keyword pinyin, source-backed functional checks, dialogue information reveal, passage evidence, transfer and no learner AI calls.');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
