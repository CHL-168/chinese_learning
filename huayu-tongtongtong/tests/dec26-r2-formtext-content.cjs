const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const original=require('../data/guest-b1/lesson.json');
const result=require('../data/guest-b1/dec26-r2-formtext.json');
const {slides,groups,oldPageMap,studyMapping}=result;
const structural=groups.filter(g=>g.kind==='structure'),text=groups.filter(g=>g.kind==='text');
assert.equal(structural.length,8);
assert.equal(text.length,4);
assert.equal(slides.length,64);
assert.equal(groups.filter(g=>g.kind==='dialogue').length,1);
assert(slides.every(s=>s.lessonTiming.designRevision===2&&s.lessonTiming.pedagogyRevision===3));
for(let i=41;i<=104;i++)assert(oldPageMap[i]?.every(x=>x>0&&x<=slides.length),String(i));
assert.equal(Object.keys(oldPageMap).length,64);
for(const g of structural){
 const sequence=g.slidePages.map(i=>slides[i-1]);
 assert.deepEqual([...new Set(sequence.map(s=>s.lessonTiming.pppStage))],['P1','P2','P3']);
 assert(sequence.every(s=>s.lessonTiming.groupKey===g.id&&s.lessonTiming.phaseId==='ppp-form'));
 assert(!sequence.some(s=>s.lessonTiming.sessionIndex||s.lessonTiming.sessionTotal));
 const p1=sequence.filter(s=>s.lessonTiming.pppStage==='P1'),p2=sequence.filter(s=>s.activityRole==='same-scene-practice'),p3=sequence.filter(s=>s.lessonTiming.pppStage==='P3');
 assert.equal(p1.length,1);assert.equal(p2.length,1);assert.equal(p3.length,1);
 assert.equal(p1[0].imageId,p2[0].imageId,g.id+' P1 and P2 must stay in the same scene');
 assert.notEqual(p2[0].imageId,p3[0].imageId,g.id+' P3 must transfer to a parallel scene');
 for(const s of [...p1,...p2,...p3]){
  assert(s.studentTask.length>10);assert(s.questions.length>=1);assert(s.questions.every(q=>q.prompt&&q.answer));
  assert.equal(s.lines.length,0,'Reference answers must not appear ahead of response');
  assert(s.sceneDescription&&s.sceneRequired&&s.imageId);
  const asset=original.assets[s.imageId];
  assert(asset&&asset.mime.startsWith('image/'));assert(fs.existsSync(path.join(__dirname,'../data/guest-b1',asset.path)));
 }
 assert(p2[0].questions.length>=2);
 const autonomous=p3[0];assert.equal(autonomous.questions.length,1);
 assert.equal(autonomous.questions[0].prompt,autonomous.studentTask);
 assert.equal(autonomous.productionTask.mode,'communicative');
 assert(autonomous.productionTask.role&&autonomous.productionTask.audience&&autonomous.productionTask.purpose&&autonomous.productionTask.product);
 assert(autonomous.productionTask.referenceOptional===true&&autonomous.productionTask.scaffold.length>0);
 assert(!/先.*圖片.*再.*個人/.test(autonomous.studentTask),'P3 is not a fixed image plus personal question pair');
 assert(!p1[0].questions.some(q=>q.prompt.includes('什麼意思')));
 assert(!p2[0].studentTask.includes('造句'));assert(!p3[0].studentTask.includes('造句'));
 const source=original.reader.learningPlan.find(p=>p.id===g.id);
 assert.deepEqual(g.examples,source.examples);assert.deepEqual(g.sourcePractice,source.sourcePractice);
}
const originals=original.reader.sourceSections.filter(s=>s.oldPage>=41&&s.oldPage<=104&&s.sourceCoverage?.practiceType);
const ids=originals.flatMap(s=>s.sourceCoverage.refs.map(r=>r.id)).sort();
const actual=slides.filter(s=>s.sourceCoverage?.practiceType).flatMap(s=>s.sourceCoverage.refs.map(r=>r.id)).sort();
assert.deepEqual(actual,ids,'No original textbook practice lost or duplicated');
const byId=new Map();
for(const s of originals){const refs=s.sourceCoverage.refs;
 if(s.sourceCoverage.practiceType==='dialogue-practice')refs.forEach((r,k)=>byId.set(r.id,s.lines.slice(3*k,3*k+3)));
}
let roles=0; for(const s of slides.filter(s=>s.activityRole==='source-role-practice')){
 assert(s.studentTask.includes('角色 B')&&s.studentTask.includes('完成對話'));
 assert.equal(s.sourceCoverage.refs.length,1);assert.equal(s.lines.length,3);
 assert.deepEqual(s.lines,byId.get(s.sourceCoverage.refs[0].id));
 assert(Number.isInteger(s.exerciseNumber));
 assert(s.questions[0].answer);
 if(['practice-20','practice-21','practice-22'].includes(s.sourceCoverage.refs[0].id))assert.equal(s.lessonTiming.groupKey,structural[0].id,'Original nonconcessive-looking practice was previously attached to comparison group');
 roles++;
}
assert.equal(roles,21);
assert(!slides.filter(s=>s.lessonTiming.groupKey===structural[7].id).some(s=>s.activityRole==='source-role-practice'));
const paragraphs=slides.filter(s=>s.lessonTiming.groupKey==='text-full');
assert(paragraphs.every(s=>s.lessonTiming.phaseId==='ppp-text'));
assert.deepEqual([...new Set(paragraphs.map(s=>s.lessonTiming.pppStage))],['P1','P2','P3']);
const full=paragraphs.find(s=>s.activityRole==='whole-text-reading');
assert(full.sourceLesson);assert.equal(full.lines.length,12);
assert.deepEqual(full.lines.map(l=>l.zh),original.reader.lines.map(l=>l.zh));
assert.deepEqual(full.paragraphs,[[0,1,2],[3,4,5],[6,7,8],[9,10,11]]);
const prediction=paragraphs.find(s=>s.activityRole==='whole-text-prediction');
assert(prediction&&prediction.sceneRequired&&prediction.imageId&&prediction.studentTask.includes('預測'));
assert(paragraphs.indexOf(prediction)<paragraphs.indexOf(full));
assert(full.studentTask.includes('段落'));
const initial=paragraphs.find(s=>s.activityRole==='whole-text-comprehension');assert.equal(initial.questions.length,3);
assert(initial.title.includes('閱讀策略')&&initial.questions.some(q=>q.prompt.includes('四段')&&q.answer.includes('第一段')&&q.answer.includes('第四段')));
assert(paragraphs.indexOf(initial)>paragraphs.indexOf(full));
const recon=paragraphs.filter(s=>s.activityRole==='paragraph-reconstruction');assert.equal(recon.length,4);
recon.forEach((s,i)=>{
 assert.equal(s.questions.length,3);
 assert.deepEqual(s.questions.map(q=>q.answer),original.reader.lines.slice(i*3,i*3+3).map(l=>l.zh));
 assert(s.studentTask.includes('組成連貫的一段話'));
});
const merged=paragraphs.find(s=>s.activityRole==='whole-text-reconstruction');assert.equal(merged.questions.length,4);
assert.deepEqual(merged.questions.map(q=>q.answer),recon.map(s=>s.questions.map(q=>q.answer).join('')));
const firstTransfer=paragraphs.findIndex(s=>s.activityRole==='discourse-transfer');
assert(firstTransfer>paragraphs.indexOf(merged),'Whole text reconstruction must precede parallel tasks');
const sourceRead=paragraphs.find(s=>s.activityRole==='source-reading-practice');
assert.deepEqual(sourceRead.questions.map(q=>q.prompt),original.reader.sourceSections.filter(s=>s.oldPage===97||s.oldPage===98).flatMap(s=>s.lines.map(l=>l.zh)));
assert.equal(sourceRead.questions.length,5);
const order=paragraphs.find(s=>s.activityRole==='paragraph-order');
assert.deepEqual(order.lines,original.reader.sourceSections.find(s=>s.oldPage===99).lines);
assert.equal(order.lines.length,6);
assert.equal(paragraphs.filter(s=>s.activityRole==='discourse-transfer').length,2);
for(const s of paragraphs.filter(s=>s.activityRole==='discourse-transfer')){
 assert(s.sceneRequired&&s.imageId);assert.equal(s.lines.length,0);assert.equal(s.questions.length,1);
 assert(s.productionTask.mode==='communicative'&&s.productionTask.role&&s.productionTask.audience&&s.productionTask.purpose&&s.productionTask.product&&s.productionTask.referenceOptional===true);
 assert.equal(s.questions[0].prompt,s.studentTask);
 assert(s.studentTask.includes('組織'));
}
assert.equal(paragraphs.filter(s=>s.activityRole==='source-integrated-task').length,4);
const dialogue=slides.filter(s=>s.lessonTiming.phaseId==='ppp-dialog');
assert.equal(dialogue.length,3);
assert.deepEqual(dialogue.map(s=>s.lessonTiming.pppStage),['P1','P2','P3']);
assert(dialogue.every(s=>s.dialogueOrigin==='extension'&&s.lessonTiming.extensionDialogue===true&&!s.sourceLesson&&!s.sourceCoverage&&s.title.includes('非教材原文')));
assert(dialogue.every(s=>s.lessonTiming.groupKey==='dialogue-extension-report'&&s.body.includes('目前沒有合成音檔')));
assert(dialogue.every(s=>!s.lines.some(l=>l.voice||l.playlistIds?.length||l.playlist?.length)));
assert.equal(dialogue[0].imageId,dialogue[1].imageId);assert.notEqual(dialogue[1].imageId,dialogue[2].imageId);
assert.equal(dialogue[0].lines.length,6);assert.deepEqual(dialogue[0].lines.map(l=>l.sp),['A','B','A','B','A','B']);
assert.deepEqual(dialogue[1].lines,dialogue[0].lines);assert(dialogue[1].studentTask.includes('交換'));
assert.equal(dialogue[2].lines.length,0);assert.equal(dialogue[2].questions.length,1);
assert.equal(dialogue[2].questions[0].prompt,dialogue[2].studentTask);
assert(dialogue[2].productionTask.mode==='communicative'&&dialogue[2].studentTask.includes('協商分工')&&dialogue[2].studentTask.includes('確認'));
assert(slides.indexOf(dialogue[0])>slides.findLastIndex(s=>s.lessonTiming.phaseId==='ppp-form'));
assert(slides.indexOf(dialogue[2])<slides.indexOf(prediction));
const dialogGroup=groups.find(g=>g.kind==='dialogue');assert.deepEqual(dialogGroup.slidePages,dialogue.map(s=>slides.indexOf(s)+1));assert.deepEqual(dialogGroup.dialogueLines,dialogue[0].lines);assert.equal(dialogGroup.lineIndices.length,0);
assert.equal(studyMapping.length,13);assert(studyMapping.every(x=>x.oldMediaUnchanged&&x.requiresAudioRegenerationForChangedQuestions));
assert(studyMapping.find(s=>s.id==='dialogue-extension-report').oldStudyId===null);
console.log('PASS 8 independent P1/P2 same-scene cycles and single autonomous P3 transfer tasks, 21 original role exercises, separate labeled A/B supplemental dialogue 3P, 12 original sentences/4 paragraphs, image prediction and 3 reading strategy questions, 5 original reading prompts, all 6 reorder rows, 2 autonomous discourse transfers, all 64 old pages, no fabricated audio.');

// R5: the optional English instruction is a separate field, not an English
// duplicate of the source passage, dialogue, or reference answer.
assert.equal(slides.filter(s=>s.studentTask.trim()&&s.studentTaskEn.trim()).length,64);
for(const s of slides){
 assert.equal(typeof s.studentTaskEn,'string');
 assert(/\b[A-Za-z]{2,}\b/.test(s.studentTaskEn));
 assert(!s.studentTaskEn.includes('undefined'));
 if(s.activityRole==='source-role-practice'){
  const form=s.studentTask.match(/「(.+)」/u)?.[1];
  assert(form&&s.studentTaskEn.includes('「'+form+'」'));
  assert(s.studentTaskEn.includes('Play role B'));
 }
 if(s.lessonTiming.phaseId==='ppp-form'){
  // Keep every explicitly specified target construction in Chinese.
  const quoted=[...s.studentTask.matchAll(/「([^」]+)」/gu)].map(m=>m[1]).filter(x=>/不論|隨著|首先|其次|甚至|對……來說|總之|因此|比起來/u.test(x));
  assert(quoted.every(x=>s.studentTaskEn.includes(x)));
 }
}
assert.equal(full.discourseMap.genre,'論述／說明');
assert.equal(full.discourseMap.title,'篇章結構');
assert.deepEqual(full.discourseMap.nodes.map(n=>n.sourceLineIndices),full.paragraphs);
assert.deepEqual(full.discourseMap.nodes.map(n=>n.icon),['topic','examples','challenge','conclusion']);
assert(full.discourseMap.nodes.every(n=>n.label.trim()&&n.summary.trim()));
assert.deepEqual(full.targetVocabulary,original.reader.vocab.map(v=>v.w));
assert.deepEqual(full.targetStructures,original.reader.grammar);
assert.equal(full.targetVocabulary.length,31);
assert.equal(full.targetStructures.length,8);
console.log('PASS 64 separate English task instructions, construction forms retained in Chinese, four exact paragraph map anchors, 31 vocabulary and 8 grammar targets.');

