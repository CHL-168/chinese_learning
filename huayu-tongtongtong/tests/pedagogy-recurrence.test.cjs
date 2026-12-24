const {chromium}=require('playwright'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8');
const app='https://pedagogy-isolated.test/launch.html',cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const synthetic=['【對話】','小青：你想搭公車嗎？','小明：如果下雨，我們就搭公車。','小青：好，我們一起去公園。','---','【詞彙】','詞語 | 拼音 | 釋義','公車 | gōngchē | bus','下雨 | xiàyǔ | rain','公園 | gōngyuán | park','一起 | yìqǐ | together','---','【語法點】','(一) 如果……就……','(二) 不但……而且……','---','【課後練習】','請回答問題：今天做什麼？'].join('\n');
const privateFixture=process.env.HUAYU_PRIVATE_SOURCE?JSON.parse(fs.readFileSync(process.env.HUAYU_PRIVATE_SOURCE,'utf8')):null;
(async()=>{
const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{
const p=await b.newPage({viewport:{width:1080,height:800}});const faults=[];
p.on('pageerror',e=>faults.push(e.message));
p.on('dialog',d=>d.dismiss());
let calls=0,reloadCalls=0;
const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/tbcl-2026-index.json'),'utf8'));
const approvedDoc={title:'已核准測試教材',source:synthetic,sourceChecked:true,level:'A2',tbcl:'3',goals:['能說明交通選擇'],slides:[{title:'哪一種交通？',lines:[{zh:'如果下雨，我們就搭公車。'}],questions:[{prompt:'用公車說一說。',answer:'我搭公車。'}]},...Array.from({length:28},(_,i)=>({title:'天氣',lines:[{zh:'下雨了。（'+(i+1)+'）'}]}))],study:[{prompt:'用公車說一說。',example:'我搭公車。',reader:{lines:[{zh:'我們搭公車去。'}],vocab:[{w:'公車'}],grammar:[]}}],exam:[{type:'reading',group:'synthetic-group',stimulus:'他們搭公車。',prompt:'他們怎麼去？',options:['機車','公車']},{type:'reading',group:'synthetic-group',stimulus:'他們搭公車。',prompt:'他們搭車嗎？',options:['是的','不是']}]};
await p.route('**/*',async r=>{
 const q=r.request(),u=new URL(q.url());
 if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
 if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
 if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
 let json={ok:true,items:[]};
 if(u.pathname.endsWith('/token'))json={access_token:'fixture',user:{id:'teacher'}};
 if(u.pathname.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
 if(u.pathname.endsWith('tbcl-2026-index.json'))json=catalog;
 if(u.pathname.endsWith('_reload')){reloadCalls++;json=approvedDoc;}
 if(u.pathname.endsWith('_history'))json={classes:[],assignments:[],work:[]};
 if(u.pathname.endsWith('_snapshot_list'))json=[];
 if(u.pathname.endsWith('/huayu-teaching-draft')){calls++;return r.fulfill({status:429,json:{code:'teacher_limit'},headers:cors});}
 return r.fulfill({headers:cors,json});
});
await p.goto(app);await p.locator('#who').fill('teacher@fixture.test');await p.locator('#pass').fill('fixture');
await p.locator('#form button').click();await p.locator('#prep-steps').waitFor();
const result=await p.evaluate(source=>{
 const goals=['能邀約朋友','能說出交通方式','能說明下雨備案'];
 unit={...unit,title:'合成教材',source,tbcl:'3',level:'A2',sourceChecked:true,goals,minutes:100,goal:goals.join('\n'),method:'溝通型',slides:[],study:[],exam:[]};
 planOK=true;syncHeader(true);$('approval').checked=true;sourceReview.checked=sourceReview.parts.map(()=>true);unit.sourceChecked=true;approveTBCL(true);
 const scope=materialTeachingScope(unit),plan=slideMethodBlueprint(unit.method,unit.minutes,unit.goals);
 const supplemented={...unit,tbclConfirmed:true,tbclExtras:[{kind:'w',name:'見面',goal:1,situation:'約時間',example:'我們下午見面。'},{kind:'w',name:'公車',goal:1},{kind:'w',name:'取消',use:false},{kind:'g',name:'先……再……',goal:2},{kind:'g',name:'如果……就……'},{kind:'g',name:'只要……就……',use:false}]};
 const supplementPlan=scopedPppBlueprint('溝通型',100,goals,materialTeachingScope(supplemented));
 const unc=materialTeachingScope({...supplemented,tbclConfirmed:false});
 if(unc.grammar.includes('先……再……')||unc.groups.flatMap(x=>x.targets).includes('見面'))throw Error('Unconfirmed supplements entered the plan');
 const testScope=materialTeachingScope({...unit,source:'【篇章】\n小青想搭公車去公園。她先查天氣，再準備出門。'});
 const testPlan=scopedPppBlueprint('任務型',100,goals,testScope);
 confirmCurrentPacing(unit,plan);
 const confirmed=hasCurrentPacing(unit,plan);
 const changed=hasCurrentPacing({...unit,minutes:101},plan);
 approvedPacing.delete(unit);
 prepShow(3,false);
 const lex={id:'ppp-lex',slots:[{kind:0},{kind:1},{kind:2}]};
 const gaps=cycleRecurrenceGaps(lex,[{vocab:[{w:'公車'},{w:'下雨'}]},{questions:[{prompt:'怎麼去？',answer:'搭公車。'}]},{questions:[{prompt:'你呢？',answer:'走路。'}]}]);
 const words=tbclAnalysisMatch([{slot:0,text:'用「公車」說一句話。',role:'practice'},{slot:0,text:'我搭公車。',role:'expected'}],[{word:'公車'}]).get('公車');
 const grammar=tbclPatternTraces('如果……就……',[{slot:0,text:'如果下雨，我們就搭車。',role:'input'},{slot:1,text:'如果下雨。下一句就去。',role:'input'},{slot:2,text:'如果不下雨，我就去公園。',role:'expected'}]);
 return {supplementWords:supplementPlan.filter(x=>x.id==='ppp-lex').flatMap(x=>x.targets||[]),supplementForms:supplementPlan.filter(x=>x.id==='ppp-form').flatMap(x=>x.targets||[]),supplementLabel:supplementPlan.some(x=>x.targets?.includes('見面')&&x.instruction.includes('不冒稱教材原文')),ids:plan.map(x=>x.id),goals:plan.filter(x=>x.id==='ppp-lex').flatMap(x=>x.targets||[]),grammar:plan.filter(x=>x.id==='ppp-form').flatMap(x=>x.targets||[]),sum:plan.reduce((n,x)=>n+x.minutes,0),testIDs:testPlan.map(x=>x.id),confirmed,changed,gaps,wordCount:words.count,wordTasks:words.tasks.size,wordExpected:words.expected.size,grammarStrong:grammar.strong.length,grammarExpected:grammar.expected.length};
},synthetic);
const titles=await p.evaluate(()=>['呈現「對……有幫助」的句型','教師提問，學生用課文內容回答','認識週末活動相關詞彙：父母、爬山、運動'].map(title=>pppStudentTitle({title,questions:[{prompt:'你週末想去哪裡？'}]})));
A.deepEqual(titles,['你週末想去哪裡？','你週末想去哪裡？','你週末想去哪裡？'],'professional headings are replaced by a learner-facing question');
const focused=await p.evaluate(source=>classroomPhaseEvidence({source,sourceChecked:true,tbclExtras:[]},{id:'ppp-dialog'},source),synthetic);
A.equal(focused.originalLines.length,3);A.ok(focused.source.includes('小明：如果下雨，我們就搭公車。'));A.ok(!focused.source.includes('請回答問題：今天做什麼？'));A.ok(focused.source.includes('公車'));
const grounded=await p.evaluate(source=>classroomGroundedSlides({source,sourceChecked:true},{id:'ppp-dialog',slots:[{kind:0},{kind:1},{kind:2}]},[{lines:[{sp:'A1',zh:'小青：你想搭公車嗎？'},{sp:'B1',zh:'小明：如果下雨，我們就搭公車。'}]},{lines:[{sp:'A',zh:'偽造的新句'}]},{studentTask:'換個情境說說。',lines:[{sp:'小青',zh:'你想搭公車嗎？'},{sp:'朋友',zh:'你要走路嗎？'}]}]).map(x=>x.lines.map(l=>[l.sp,l.zh])),synthetic);
A.deepEqual(grounded[0],grounded[1]);A.deepEqual(grounded[0].map(l=>l[0]),['小青','小明']);A.deepEqual(grounded[2],[['朋友','你要走路嗎？']]);
const modifiedHelp=await p.evaluate(()=>{const t=tbclPatternTraces('對……有幫助',[{text:'爬山對健康有很大的幫助。',role:'input'},{text:'看書對學習有一些幫助。',role:'expected'},{text:'運動對健康有幫助。',role:'input'},{text:'他對我說。這件事有幫助。',role:'input'}]);return [t.strong.length,t.expected.length];});
A.deepEqual(modifiedHelp,[2,1],'degree-modified 有幫助 is grammatical in the same clause; cross-sentence anchors do not count');
A.equal(result.sum,100);A.ok(result.ids.includes('ppp-dialog')&&!result.ids.includes('ppp-text'));A.ok(result.testIDs.includes('ppp-text')&&!result.testIDs.includes('ppp-dialog'));
A.equal(result.goals.length,4);A.equal(result.grammar.length,2);A.ok(result.supplementLabel);A.equal(result.supplementWords.length,5);A.ok(result.supplementWords.includes('見面')&&!result.supplementWords.includes('取消'));A.equal(result.supplementForms.length,3);A.ok(result.supplementForms.includes('先……再……')&&!result.supplementForms.includes('只要……就……'));A.ok(result.confirmed&&!result.changed);
A.deepEqual(result.gaps.words,['下雨']);A.deepEqual([result.wordCount,result.wordTasks,result.wordExpected,result.grammarStrong,result.grammarExpected],[1,1,1,1,1]);
await p.getByRole('button',{name:'確認課程流程與時間 → 教案與簡報'}).click();
A.equal(await p.locator('#prep-step-4').isVisible(),true);A.equal(calls,0);
A.equal(await p.evaluate(()=>hasCurrentPacing(unit,slideMethodBlueprint(unit.method,unit.minutes,unit.goals))),true);
if(privateFixture){
 const privateResult=await p.evaluate(d=>{
 const draft={...d,sourceChecked:true};
 const scope=materialTeachingScope(draft),survey=lessonSurvey(draft);
 const plan=scopedPppBlueprint('溝通型',100,['可完成溝通任務'],scope);
 return {vocab:survey.vocab.length,grammar:survey.grammar.length,dialog:survey.dialog.length,sourceText:survey.text.length,lexicalTargets:new Set(plan.filter(x=>x.id==='ppp-lex').flatMap(x=>x.targets||[])).size,grammarTargets:new Set(plan.filter(x=>x.id==='ppp-form').flatMap(x=>x.targets||[])).size,hasDiscourse:plan.some(x=>x.id==='ppp-text'),hasDialogue:plan.some(x=>x.id==='ppp-dialog'),minutes:plan.reduce((s,x)=>s+x.minutes,0),cycles:plan.length};
 },privateFixture);
 console.log('Private source inventory checks (counts only):',privateResult);
 A.equal(privateResult.vocab,privateFixture.vocab.length);A.equal(privateResult.grammar,privateFixture.grammar.length);A.equal(privateResult.lexicalTargets,privateFixture.vocab.length);A.equal(privateResult.grammarTargets,privateFixture.grammar.length);A.equal(privateResult.dialog,privateFixture.dialog.length);A.ok(privateResult.hasDialogue);A.equal(privateResult.hasDiscourse,privateFixture.text.length>0);A.equal(privateResult.minutes,100);
}
// The staff tab must use the active approved ID even when unit.id is absent.
await p.evaluate(d=>{unit={...d};delete unit.id;active='approved-version';},approvedDoc);
await p.locator('[data-staff-tab="tbcl"]').click();await p.locator('#staff-tbcl-open').click();
await p.getByRole('dialog',{name:'TBCL 學習分析'}).waitFor();
await p.getByText('語法點複現熱圖',{exact:true}).waitFor();
A.equal(reloadCalls,3);
const evidence=p.locator('[data-tbcl-analysis] .tbcl-evidence');
const trigger=p.getByRole('button',{name:'公車 在簡報出現 2 次'});
await trigger.click();
A.match(await evidence.innerText(),/簡報｜第 1 張 第 1 問 提問/);
A.match(await evidence.innerText(),/第 1 張 示範第 1 句/);
A.ok(!(await evidence.innerText()).includes('參考回應（教師）'));
await p.getByRole('button',{name:'返回熱圖'}).click();A.ok(await trigger.evaluate(e=>document.activeElement===e));
A.equal(await evidence.isVisible(),false);
await p.getByRole('button',{name:'公車 在評量出現 2 次'}).click();
A.match(await evidence.innerText(),/第 1、2 題共用 題材/);
A.match(await evidence.innerText(),/第 1 題 選項 B/);
await p.getByRole('button',{name:'返回熱圖'}).click();
await p.getByRole('button',{name:/公車 在自學出現/}).click();
A.match(await evidence.innerText(),/教材課文第 1 句/);
A.match(await evidence.innerText(),/自學第 1 項 提問/);
await p.getByRole('button',{name:'返回熱圖'}).click();
await p.getByRole('button',{name:'下雨 在簡報出現 29 次'}).click();
A.equal(await evidence.locator('li').count(),12);
await p.getByRole('button',{name:'顯示更多原句'}).click();
await p.getByRole('button',{name:'顯示更多原句'}).click();
A.equal(await evidence.locator('li').count(),29);
A.match(await evidence.innerText(),/第 29 張 示範第 1 句/);
A.equal(await p.getByRole('button',{name:'顯示更多原句'}).isVisible(),false);
await p.getByRole('button',{name:'返回熱圖'}).click();
await p.setViewportSize({width:390,height:740});
A.deepEqual(await p.locator('.tbcl-heat-scroll').evaluateAll(nodes=>nodes.map(e=>e.scrollWidth>e.clientWidth)),[true,true],'localized table overflow, not page overflow');
A.ok(await p.locator('[data-tbcl-analysis]').evaluate(e=>e.scrollWidth<=e.clientWidth+2));
const roleEvidence=await p.evaluate(()=>{const d={study:[{stimulus:'用「公車」說一句話。',prompt:'用「公車」說一句話。'}]},r=tbclAnalysisSources('study',d),a=tbclAnalysisMatch(r,[{word:'公車'}]).get('公車');return {count:a.count,tasks:a.tasks.size,locations:[...a.taskEvidence.values()].map(r=>[r.label,r.otherLabels])};});
A.deepEqual(roleEvidence,{count:1,tasks:1,locations:[['自學第 1 項 提問',['自學第 1 項 情境']]]});
A.deepEqual(faults,[]);console.log('PASS: teacher confirms content-aware plan, source-only modules, vocabulary and construction cycles, teaching-use evidence separated from surface recurrence (mocked backend).');
}finally{await b.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1});
