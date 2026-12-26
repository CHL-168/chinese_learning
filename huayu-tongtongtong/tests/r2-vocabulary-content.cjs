const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const crypto=require('node:crypto');
const base=path.resolve(__dirname,'../data/guest-b1');
const lesson=require(path.join(base,'lesson.json'));
const C=require(path.join(base,'dec26-r2-vocab.json'));
const words=lesson.reader.vocab.map(v=>v.w);
assert.equal(words.length,31);
const grouped=C.groups.flatMap(g=>g.words);
assert.equal(grouped.length,31);
assert.deepEqual([...new Set(grouped)].sort(),[...words].sort(),'all source lexemes covered exactly once');
assert.notDeepEqual(grouped,words,'not a source-order chunking');
assert.deepEqual(Object.keys(C.oldPageMap).map(Number).sort((a,b)=>a-b),Array.from({length:40},(_,i)=>i+1));
for(const pgs of Object.values(C.oldPageMap))assert(pgs.every(p=>Number.isInteger(p)&&C.slides[p-1]));
assert(C.slides[1].vocabularyOverview.length===8 && !C.slides[1].sceneRequired);
assert.deepEqual(C.slides[1].vocabularyOverview.flatMap(g=>g.words),grouped);
const included=(ws,text,label)=>ws.forEach(w=>assert(text.includes(w),label+': missing '+w));
const scenes=new Set();
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const P1P2=C.groups.flatMap(g=>g.slidePages.slice(0,2).map(n=>{
 const s=structuredClone(C.slides[n-1]);delete s.lessonTiming.designRevision;delete s.lessonTiming.pedagogyRevision;delete s.studentTaskEn;return s;
}));
assert.equal(hash(P1P2),'fc893f7ce7f6d70908db8f8afd10c29e8c072d5b0577a307e668a938f5b03354','P1/P2 same evidence and restricted question cycle, not modified by P3 redesign');
for(const [k,h] of Object.entries({
 oldPageMap:'530a24add6c90693ec7ee8b92ee7813f342057e4fed2d3642b1e39df8573111b',
 groups:'c2457ee70da4299d20d7e8f27b792a13391cd334924138566a587d4bb15d40eb',
 integratedPages:'c3b510e13315a893b08762978094b15898b0c2a206e0f84cc4f02d4d6ccd493d',
 originalVocabularyExamples:'cdfee9b93ecd1cdae22c7e47b705b2189928a1652993266dbff92115fb92050c',
 originalVocabActivities:'9779a6b45848ca3513f46374a9ab058f69395734bf9229d9a0ab0c262aac5349'
}))assert.equal(hash(C[k]),h,k+' remains byte-equivalent to approved candidate');
assert.equal(C.slides.length,34,'P3 redesign retains page count and old/new mapping');
// The English language aid changes only the standalone task instruction. Source
// examples, question text, reference answers, Chinese learning content and graph
// of old/new pages must remain exactly the previously verified fragment.
const withoutAid=structuredClone(C);
for(const s of withoutAid.slides)delete s.studentTaskEn;
assert.equal(hash(withoutAid),'5d288286039c0c0318dcccf4ae2d1baa53778aa1f8ddf8cd6ebaa7a3be811858',
  'instruction translation must not alter any other curriculum field');
const checkEnglishAid=s=>{
  assert.equal(typeof s.studentTaskEn,'string');
  assert(s.studentTaskEn.trim().length>0 && /[A-Za-z]{3,}/.test(s.studentTaskEn),'real English instruction, not an empty or Chinese-only fallback');
  assert.notEqual(s.studentTaskEn,s.studentTask);
  if(s.lessonTiming?.groupKey!=='vocab-integrated'){
    const g=C.groups.find(g=>g.id===s.lessonTiming?.groupKey);
    if(g)included(g.words,s.studentTaskEn,'English aid keeps the whole Chinese target vocabulary list');
  }else included(s.lessonTiming.coverageTargets,s.studentTaskEn,'English integrated aid keeps all Chinese target words');
};
assert.equal(C.slides.filter(s=>s.studentTask&&s.studentTaskEn).length,34);
for(const s of C.slides)checkEnglishAid(s);
for(const modify of [
 s=>{delete s.studentTaskEn;},
 s=>{s.studentTaskEn=s.studentTask;},
 s=>{s.studentTaskEn=s.studentTaskEn.replace('科技','technology');}
]){
 const broken=structuredClone(C.slides[2]);modify(broken);assert.throws(()=>checkEnglishAid(broken));
}

function assertProduction(s,ws){
 assert.equal(s.lessonTiming.designRevision,2);
 assert.equal(s.lessonTiming.pedagogyRevision,3);
 assert.equal(s.lessonTiming.stage,'P3');
 assert.equal(s.lines.length,0,'no upfront model answer');
 assert.equal(s.questions.length,1,'single cohesive communicative output; no question ladder');
 assert.equal(s.questions[0].prompt,s.studentTask,'same task shown once; sole question slot is the optional reference');
 assert(!/回答兩個任務|依序回答兩個問題|先觀察新的情境圖，再回想自己的經驗|第[一二12]題|第[一二12]個任務/.test(s.studentTask),'old serial prompt template must not recur');
 const p=s.productionTask;
 assert.equal(p?.mode,'communicative');
 assert.equal(p.referenceOptional,true,'model response is optional and revealed on demand');
 for(const k of ['role','audience','purpose','product'])assert(typeof p[k]==='string'&&p[k].length>0,'actual communicative '+k);
 assert(Array.isArray(p.scaffold)&&p.scaffold.length>0&&p.scaffold.every(t=>typeof t==='string'&&t.length>0),'optional cues available');
 assert(p.scaffold.every(t=>!s.questions[0].answer.includes(t)),'scaffolds are cues not disclosed reference sentences');
 included(ws,s.studentTask,'complete target list');
 included(ws,s.questions[0].answer,'coherent reference response');
 assert(s.questions[0].answer!==s.studentTask);
}

for(const g of C.groups){
 const group=g.slidePages.map(n=>C.slides[n-1]);
 assert.deepEqual(group.map(s=>s.lessonTiming.stage),['P1','P2','P3']);
 assert(group.every(s=>s.lessonTiming.groupKey===g.id&&s.lessonTiming.phaseId==='ppp-lex'));
 const [p1,p2,p3]=group;
 assert.equal(p1.imageId,p2.imageId,'P1/P2 keep shared visual context');
 assert.notEqual(p3.imageId,p2.imageId,'P3 present a real parallel scene');
 const targets=s=>s.vocab.map(v=>v.w);
 for(const s of group){
   assert.deepEqual(targets(s),g.words);
   assert(s.sceneRequired && s.alt && s.sceneDescription && s.studentTask);
   included(g.words,s.studentTask,g.id+' task');
   assert(!s.lessonTiming.sessionIndex&&!s.lessonTiming.sessionTotal);
   scenes.add(s.imageId);
 }
 assert.equal(p1.questions.length,0);
 assert.equal(p1.lines.length,2,'coherent P1 model is two linked sentences');
 included(g.words,p1.lines.map(l=>l.zh).join('\n'),g.id+' P1');
 assert.equal(p2.lines.length,0,'do not reveal answers before P2');
 assert.equal(p3.lines.length,0,'do not reveal answers before P3');
 assert.equal(p2.questions.length,2,'P2 retains staged restricted prompts anchored to the same scene');
 assertProduction(p3,g.words);
 assert(group.every(s=>s.lessonTiming.designRevision===2&&s.lessonTiming.pedagogyRevision===3));
 included(g.words,p2.questions.map(q=>q.answer).join('\n'),g.id+' P2');
 for(const q of p3.questions)included(g.words,q.answer,g.id+' P3');
 for(const s of group)for(const q of s.questions){assert(q.prompt&&q.answer&&q.promptTr&&q.answerTr);assert.notEqual(q.prompt,q.answer);}
}
// Negative regression locks: do not simply reintroduce the old question ladder,
 // duplicate task text under a different prompt, pre-reveal output or omit the receiver/product.
const valid=C.slides[C.groups[0].slidePages[2]-1],ws=C.groups[0].words;
for(const worsen of [
 s=>s.questions.push(structuredClone(s.questions[0])),
 s=>s.questions[0].prompt='回想自己經驗，回答另一題。',
 s=>{s.lines=[{zh:s.questions[0].answer}]},
 s=>{s.productionTask.referenceOptional=false},
 s=>{s.productionTask.purpose=''},
 s=>{s.productionTask.audience=''},
 s=>{s.studentTask+=' 依序回答兩個問題。';s.questions[0].prompt=s.studentTask;}
]){
 const bad=structuredClone(valid);worsen(bad);assert.throws(()=>assertProduction(bad,ws));
}
assert.equal(new Set(C.groups.map(g=>C.slides[g.slidePages[2]-1].productionTask.purpose)).size,C.groups.length,'each P3 has its own communicative purpose');
assert.equal(new Set(C.groups.map(g=>C.slides[g.slidePages[2]-1].productionTask.audience)).size,C.groups.length,'each P3 has its own actual audience');
const report=C.integratedPages.map(n=>C.slides[n-1].productionTask);
assert.equal(new Set(report.map(x=>x.reportId)).size,1,'one report across pages');
assert.equal(new Set(report.map(x=>x.reportTitle)).size,1);
assert.equal(new Set(report.map(x=>x.product)).size,1);
assert.equal(new Set(report.map(x=>x.audience)).size,1);
assert.deepEqual(report.map(x=>x.partIndex),[1,2,3,4]);
assert(report.every(x=>x.partTotal===4));
assert.equal(new Set(report.map(x=>x.partTitle)).size,4);
const integrated=C.integratedPages.flatMap(n=>C.slides[n-1].lessonTiming.coverageTargets);
assert.deepEqual([...integrated].sort(),[...words].sort(),'integrated report covers all 31 words without repetition');
for(const n of C.integratedPages){
 const s=C.slides[n-1];
 assert.equal(s.lessonTiming.groupKey,'vocab-integrated');assert.equal(s.lessonTiming.stage,'P3');
 assertProduction(s,s.lessonTiming.coverageTargets);
 included(s.lessonTiming.coverageTargets,s.studentTask,'integrated task');
 included(s.lessonTiming.coverageTargets,s.questions.map(q=>q.answer).join('\n'),'integrated references');
 scenes.add(s.imageId);
}
for(const id of scenes){
 const a=lesson.assets[id];assert(a&&a.mime.startsWith('image/'));
 const data=fs.readFileSync(path.join(base,a.path));
 assert.equal(data.length,a.bytes);
 assert.equal(crypto.createHash('sha256').update(data).digest('hex'),a.sha256);
}
assert.equal(C.originalVocabularyExamples.reduce((n,x)=>n+x.lines.length,0),30);
for(const x of C.originalVocabularyExamples){
 const original=lesson.reader.sourceSections.find(s=>s.oldPage===x.oldPage);
 assert.equal(original?.sourceCoverage?.kind,'vocab-examples');assert.deepEqual(x.lines,original.lines);
}
assert.deepEqual(C.originalVocabActivities.map(x=>x.oldPage),[1,36,37,38,39]);
for(const rec of C.originalVocabActivities){
 const actual=C.oldPageMap[rec.oldPage].map(n=>C.slides[n-1]).find(s=>JSON.stringify(s.lines)===JSON.stringify(rec.slide.lines));
 assert(actual,'original activity text preserved for page '+rec.oldPage);
 assert.deepEqual(actual.lessonTiming.coveragePracticeKeys,rec.slide.lessonTiming.coveragePracticeKeys);
}
for(const row of C.studyMapping){
 assert(row.previousApprovedGroupIds.length);
 assert.equal(row.voiceSlots.length,6);
 const group=C.groups.find(g=>g.id===row.newId),p3=C.slides[group.slidePages[2]-1],ref=p3.questions[0];
 assert.equal(row.draft.media.imageId,C.slides[group.slidePages[0]-1].imageId);
 assert.equal(row.draft.media.parallelImageId,p3.imageId);
 assert.equal(row.draft.media.material.transfer,'【平行情境】\n情境：'+p3.sceneDescription+'\n問：'+ref.prompt+'\n答：'+ref.answer);
 assert.deepEqual(row.personalTransfer,ref,'no separate personal question reintroduced in draft transfer map');
 assert.deepEqual(row.productionTask,p3.productionTask);
 assert.equal(row.voiceSlots.find(v=>v.slot==='p0q').text,ref.prompt);
 assert.equal(row.voiceSlots.find(v=>v.slot==='p0a').text,ref.answer);
 for(const item of row.voiceSlots){
   if(item.status==='requires-synthesis')assert.deepEqual(item.playlistIds,[],'do not attach mismatched audio to new study text');
   else{
     assert(item.playlistIds.length);
     const exact=lesson.study.flatMap(s=>Object.values(s.media?.cycleVoice||{})).find(v=>v.base===item.text);
     assert(exact);
   }
 }
}
console.log('PASS: '+C.groups.length+' relational vocabulary groups; 31/31 unique source words, '+C.slides.length+' coherent slides (8 separate single-output communicative P3 + 4 consecutive report parts), '+scenes.size+' verified immutable visuals, 30 original examples, 5 original activity pages, integrated 31/31 report; seven negative regression cases; no synthesized/old voice mismatch; 34/34 separate English student instructions with Chinese target lists retained and no other data changed.');
