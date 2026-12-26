const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const original=require('../data/guest-b1/lesson.json');
const result=require('../data/guest-b1/dec26-r2-formtext.json');
const {slides,groups,oldPageMap,studyMapping}=result;
const structural=groups.filter(g=>g.kind==='structure'),text=groups.filter(g=>g.kind==='text');
assert.equal(structural.length,8);
assert.equal(text.length,4);
assert.equal(slides.length,60);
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
 assert(p2[0].questions.length>=2);assert(p3[0].questions.length>=2);
 assert(p3[0].studentTask.includes('再'),'P3 describes image before moving to personal experience');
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
const initial=paragraphs.find(s=>s.activityRole==='whole-text-comprehension');assert(initial.questions.length>=5);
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
 assert(s.sceneRequired&&s.imageId);assert.equal(s.lines.length,0);assert.equal(s.questions.length,2);
}
assert.equal(paragraphs.filter(s=>s.activityRole==='source-integrated-task').length,4);
assert.equal(studyMapping.length,12);assert(studyMapping.every(x=>x.oldMediaUnchanged&&x.requiresAudioRegenerationForChangedQuestions));
console.log('PASS 8 independent P1/P2/P3 cycles, 21 original role exercises and exact source mapping, 12 original sentences/4 paragraphs, 5 reading prompts, all 6 reorder rows, 2 paragraph transfers, all 64 old pages, no fabricated audio.');
