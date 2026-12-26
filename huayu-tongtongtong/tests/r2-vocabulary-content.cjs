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
 assert(p2.questions.length===2&&p3.questions.length===2);
 included(g.words,p2.questions.map(q=>q.answer).join('\n'),g.id+' P2');
 for(const q of p3.questions)included(g.words,q.answer,g.id+' P3');
 for(const s of group)for(const q of s.questions){assert(q.prompt&&q.answer&&q.promptTr&&q.answerTr);assert.notEqual(q.prompt,q.answer);}
}
const integrated=C.integratedPages.flatMap(n=>C.slides[n-1].lessonTiming.coverageTargets);
assert.deepEqual([...integrated].sort(),[...words].sort(),'integrated report covers all 31 words without repetition');
for(const n of C.integratedPages){
 const s=C.slides[n-1];
 assert.equal(s.lessonTiming.groupKey,'vocab-integrated');assert.equal(s.lessonTiming.stage,'P3');
 assert.equal(s.lines.length,0);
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
 for(const item of row.voiceSlots){
   if(item.status==='requires-synthesis')assert.deepEqual(item.playlistIds,[],'do not attach mismatched audio to new study text');
   else{
     assert(item.playlistIds.length);
     const exact=lesson.study.flatMap(s=>Object.values(s.media?.cycleVoice||{})).find(v=>v.base===item.text);
     assert(exact);
   }
 }
}
console.log('PASS: '+C.groups.length+' relational vocabulary groups; 31/31 unique source words, '+C.slides.length+' coherent slides, '+scenes.size+' verified immutable visuals, 30 original examples, 5 original activity pages, integrated 31/31 report; no synthesized/old voice mismatch.');
