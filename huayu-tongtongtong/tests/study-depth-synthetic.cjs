// Original synthetic craft-workshop source. No publisher material or copied data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {serveSiteAssets}=require('./fixture-site-assets.cjs');
const html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8'),url='https://synthetic-depth.test/launch.html';
(async()=>{const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const page=await browser.newPage(),remote=[];
 await page.route('**/*',async route=>{const u=route.request().url();if(u===url)return route.fulfill({body:html,contentType:'text/html'});
 if(await serveSiteAssets(route,url))return;
 if(new URL(u).origin===new URL(url).origin){const p=path.join(__dirname,'..',new URL(u).pathname);if(fs.existsSync(p)&&fs.statSync(p).isFile())return route.fulfill({path:p});}
 remote.push(u);return route.abort();});
 await page.goto(url);
 const out=await page.evaluate(()=>{
  const source='【生詞】\n詞語 | 拼音 | 釋義\n縫補 | féngbǔ | mend\n針線 | zhēnxiàn | needle and thread\n---\n【語法點】\n一邊……一邊……：兩個動作同時進行。\n---\n【篇章】\n阿荷在布袋上畫了記號，拿出針線準備縫補。她一邊縫布袋，一邊聽窗外的雨聲。\n午休結束前，她把修好的布袋還給管理員。';
  const lines=['阿荷在布袋上畫了記號，拿出針線準備縫補。','她一邊縫布袋，一邊聽窗外的雨聲。','午休結束前，她把修好的布袋還給管理員。'].map(zh=>({sp:'',zh}));
  const extension=[{sp:'甲',zh:'這個布袋破了，還能修嗎？'},{sp:'乙',zh:'拿針線來，我可以縫補。'},{sp:'甲',zh:'什麼時候能還給管理員？'},{sp:'乙',zh:'午休結束前就可以。'}];
  const slide=(module,stage,lines,targets=[],extra={})=>({title:module+'｜手作工坊',lines,studentTask:stage==='產出'?'跟工坊同伴商量如何修理圍裙。':'',studentTaskEn:stage==='產出'?'Discuss how to repair an apron with your workshop partner.':'',lessonTiming:{phase:module+'｜'+stage,coverageTargets:targets},...extra});
  const slides=[
    slide('情境詞彙','呈現',[lines[0]],['縫補','針線']),slide('情境詞彙','產出',[],['縫補','針線']),
    slide('句型構式','呈現',[lines[1]],['一邊……一邊……']),slide('句型構式','產出',[],['一邊……一邊……']),
    slide('情境對話','呈現',extension,[],{dialogueOrigin:'extension'}),slide('情境對話','產出',[],[],{dialogueOrigin:'extension'}),
    slide('篇章','呈現',lines),slide('篇章','產出',[])];
  const d={source,sourceChecked:true,method:'溝通型',level:'B1',tbcl:'4',goals:['說明工坊修理活動'],slides,study:[]};
  const reader=studyAlignedReader(d),plan=studyAlignedPlan(d,reader,{lessonUnits:true}),legacy=studyAlignedPlan(d,reader);
  const gloss={'縫補':{py:'féngbǔ',tr:'mend',meaning:'用線修好破損處',collocations:['縫補布袋','縫補衣服']},'針線':{py:'zhēnxiàn',tr:'needle and thread',meaning:'用來縫衣的工具',collocations:['拿出針線','準備針線']}};
  const rows=plan.map((g,i)=>{
    const model=studyDepthModel(g,reader);
    const evidence=model[0]?.zh||g.source.split('\n')[0];
    const aid={words:g.words.map(w=>({w,...gloss[w]})),modelLines:model,productionTask:'向同伴說明修理圍裙的方法。',productionInstructionEn:'Explain how to repair an apron to your partner.',assessment:[{id:'check-'+i,kind:'single-choice',prompt:'根據本組資訊，修理工坊要處理哪一類事情？',options:['修理布料用品','進行游泳訓練','參加烘焙競賽'],correct:0,feedback:'本組資訊說明布料用品修理。',wrongReasons:['','不是游泳活動。','不是烘焙活動。'],targets:g.words,evidence}]};
    return {studyCoverageId:g.id,prompt:'工坊任務 '+i,studyUnit:studyBuildUnit(g,{prompt:'工坊任務 '+i,material:{},example:'請帶圍裙來工坊。'},reader,aid,true)};
  });
  const publicPlan=studyAlignedPublic(plan,rows),issues=plan.map((g,i)=>studyUnitIssue(rows[i].studyUnit,g,reader)).filter(Boolean);
  const gate=(items=rows,groups=publicPlan)=>studyReviewedUnitsIssue(d,reader,items,groups);
  const changed=structuredClone(rows),idx=plan.findIndex(g=>g.kind==='text');changed[idx].studyUnit.learning.modelLines[0].zh='這不是原文。';changed[idx].studyUnit.learning.modelLines[0].base='這不是原文。';
  const badFeedback=structuredClone(rows);badFeedback[0].studyUnit.assessment.items[0].wrongReasons=['','',''];
  const lostSource=structuredClone(publicPlan);lostSource.find(g=>g.kind==='text').lineIndices.pop();
  const badEvidence=structuredClone(rows);badEvidence[0].studyUnit.assessment.items[0].evidence='遙遠的火山噴發。';
  const extensionGroup=plan.find(g=>g.extension),extensionRow=rows.find(r=>r.studyCoverageId===extensionGroup?.id);
  const fixedGroup={kind:'vocabulary',words:['入口'],slides:[{slide:{phase:'產出',studentTask:'向同伴說明如何找到入口。',studentTaskEn:'Explain to a partner how to find the entrance.'}}]};
  const withoutEn={...fixedGroup,slides:[{slide:{...fixedGroup.slides[0].slide,studentTaskEn:''}}]};
  const syntheticRow={prompt:'請說明路線。',material:{}};
  const teacherTask=studyFixedProduction(fixedGroup),pendingTask=studyFixedProduction(withoutEn);
  const fixedPair=studyProductionPair(fixedGroup,syntheticRow,{productionTask:'AI另作任務。',productionInstructionEn:'Describe another unrelated task.'},true);
  const pairWithLabel={productionBinding:'fixed',productionTask:pendingTask.taskZh+'\n目標詞句：入口',productionInstructionEn:'Explain to a partner how to find the entrance.\nTarget language: 入口'};
  const repairedPair=studyProductionPair(withoutEn,syntheticRow,pairWithLabel,true);
  const invalidEn={...fixedGroup,slides:[{slide:{...fixedGroup.slides[0].slide,studentTaskEn:'Please 翻譯這個任務 now.'}}]};const corrected=studyProductionPair(invalidEn,syntheticRow,pairWithLabel,true);const refused=studyProductionPair(fixedGroup,syntheticRow,{...pairWithLabel,productionInstructionEn:'Describe an unrelated trip to a friend.'},true);
  const unmatched=studyProductionPair(withoutEn,syntheticRow,{productionTask:'請描述車站。',productionInstructionEn:'Describe the station to a partner.'},true);
  const generatedPair=studyProductionPair({slides:[]},syntheticRow,{productionBinding:'generated',productionTask:'向同伴說明新路線。',productionInstructionEn:'Explain the new route to a partner.'},true);
  return {teacherTask,pendingTask,fixedPair,repairedPair,corrected,refused,unmatched,generatedPair,sourceUnchanged:d.source===source,reader:reader.lines.map(x=>x.zh),expected:lines.map(x=>x.zh),legacy:legacy.some(g=>g.extension),kinds:plan.map(g=>g.kind),targets:plan.filter(g=>g.kind==='vocabulary').flatMap(g=>g.words),count:rows.length,checked:rows.filter(r=>r.studyUnit.qualityRevision===1&&r.studyUnit.assessment.items.length).length,extension:extensionGroup?.lineIndices,extendedTurns:extensionRow?.studyUnit.learning.modelLines.map(x=>({sp:x.sp,zh:x.zh})),expectedTurns:extension,issues,gate:gate(),missingGate:gate(rows.slice(1)),changedGate:gate(changed),feedbackGate:gate(badFeedback),coverageGate:gate(rows,lostSource),evidenceGate:gate(badEvidence)};
 });
 console.log(JSON.stringify(out));assert.deepEqual(out.teacherTask,{taskZh:'向同伴說明如何找到入口。',instructionEn:'Explain to a partner how to find the entrance.'});assert.deepEqual(out.pendingTask,{taskZh:'向同伴說明如何找到入口。',instructionEn:''});assert.deepEqual(out.fixedPair,{task:out.teacherTask.taskZh,eng:out.teacherTask.instructionEn});assert.deepEqual(out.repairedPair,{task:out.pendingTask.taskZh+'\n目標詞句：入口',eng:out.teacherTask.instructionEn+'\nTarget language: 入口'});assert.deepEqual(out.corrected,out.repairedPair);assert.deepEqual(out.refused,out.fixedPair);assert.deepEqual(out.unmatched,{task:out.pendingTask.taskZh,eng:''});assert.deepEqual(out.generatedPair,{task:'向同伴說明新路線。',eng:'Explain the new route to a partner.'});assert(out.sourceUnchanged);assert.deepEqual(out.reader,out.expected);assert.equal(out.legacy,false);assert.deepEqual([...new Set(out.kinds)].sort(),['dialogue','structure','task','text','vocabulary']);assert.deepEqual(out.targets.sort(),['針線','縫補'].sort());assert.equal(out.count,out.checked);assert.deepEqual(out.extension,[]);assert.deepEqual(out.extendedTurns,out.expectedTurns);assert.deepEqual(out.issues,[]);assert.equal(out.gate,'');assert(out.missingGate&&out.changedGate&&out.feedbackGate&&out.coverageGate&&out.evidenceGate);
 assert(remote.every(u=>new URL(u).hostname!=='synthetic-depth.test'));console.log('PASS synthetic source depth, source and extension separation, five categories, all-unit checks and positive/negative save gates; all external requests blocked.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
