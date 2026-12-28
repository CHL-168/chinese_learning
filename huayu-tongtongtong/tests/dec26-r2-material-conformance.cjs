const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const lesson=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/guest-b1/lesson.json'),'utf8'));
const sha=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
// Immutable source and already approved audio/assessment snapshots. Never
// silently relabel old audio with new words when regrouping the projection.
for(const [value,hash,name] of [
 [lesson.reader.lines,'469a724ec6546efd5cf191c26c9c08b369b7e2030773d1151e48c64daeadb760','12 source sentences'],
 [lesson.reader.vocab,'95287684fb2ac4ad07c826206cb59e4c922b2868c7499b9835d9dd38caf78c0e','31 source words'],
 [lesson.reader.grammar,'bde5593f925eeba83fff148bbea7d3b35f030bdfb629c2a2324674cc95ae303d','8 structures'],
 [lesson.reader.sourceSections,'2aa119cacbbe726884fd3567c1f86b2bc8c1877e96cc537104ad817be6472519','41 original examples/exercise sections'],
 [lesson.study,'3be61445c44fe61fece528b631d4543f968e6513829ab119baa94c0f2a011bff','32 approved study units with exact audio references'],
 [lesson.exam,'14a39a18977039edb38c5e548668b91e3d9661115c7b77da051df793292b8185','20 approved assessment questions'],
 [Object.fromEntries(Object.entries(lesson.assets).filter(([id])=>!new Set((lesson.reader.pronunciation||[]).map(x=>x.assetId)).has(id))),'61cfce3c3549926e2c9e270bfde36e5f10c90c2aad6f3f21c968da358b5a60ad','229 original immutable public assets']
]) assert.equal(sha(value),hash,name);
assert.equal(lesson.reader.sourceSections.length,41);
assert.equal(lesson.reader.textParagraphs.length,4);
assert.deepEqual(lesson.reader.textParagraphs.flatMap(x=>x.lineIndices),Array.from({length:12},(_,i)=>i));
assert.equal(lesson.reader.classroomRevision,3);
const groups=lesson.reader.classroomPlan,orig=lesson.reader.vocab.map(x=>x.w);
const vocabulary=groups.filter(x=>x.kind==='vocabulary'),structure=groups.filter(x=>x.kind==='structure'),text=groups.filter(x=>x.kind==='text');
assert.deepEqual(vocabulary.flatMap(x=>x.words).sort(),orig.sort(),'all 31 words exactly once');
assert.equal(structure.length,8,'one plan per approved structure');
assert(text.length>=1);
const dialog=groups.filter(g=>g.kind==="dialogue");
assert.equal(dialog.length,1);
assert(!lesson.slides.some(s=>s.lessonTiming?.phaseId==="ppp-cando"),"student Can-do recap removed");
assert(lesson.goals.length>0,"teacher goals retained");
const dSlides=lesson.slides.filter(s=>s.lessonTiming?.phaseId==="ppp-dialog");
assert.equal(dSlides.length,3);
for(const s of dSlides){assert.equal(s.dialogueOrigin,"extension");assert.equal(s.lessonTiming.extensionDialogue,true);assert.notEqual(s.sourceCoverage?.sourceRole,"original");}
assert(dSlides[0].lines.length>=4,"complete extension dialogue");
const p1Text=lesson.slides.filter(s=>s.lessonTiming?.phaseId==="ppp-text"&&s.lessonTiming?.pppStage==="P1");
assert.equal(p1Text.length,3);assert(p1Text[0].imageId,"context before reading");assert.deepEqual(p1Text[1].lines.map(l=>l.zh),lesson.reader.lines.map(l=>l.zh));assert.equal(p1Text[2].questions.length,3);
const outputs=lesson.slides.filter(s=>s.productionTask);assert.equal(outputs.length,23);
for(const s of outputs){const p=s.productionTask;assert.equal(p.mode,"communicative");assert(p.role&&p.audience&&p.purpose&&p.product);assert.equal(p.referenceOptional,true);assert.equal(s.questions.length,1);assert.equal(s.questions[0].prompt,s.studentTask);assert.equal(s.lines?.length||0,0);}
for(const s of lesson.slides){
 assert.equal(s.lessonTiming?.pedagogyRevision,3);assert.equal(s.lessonTiming?.assistanceRevision,1);
 assert(s.studentTask?.trim()&&s.studentTaskEn?.trim()&&/[A-Za-z]{3}/.test(s.studentTaskEn),"verified instruction translation");
 assert.notEqual(s.studentTask,s.studentTaskEn);
}
const mapped=lesson.slides.filter(s=>s.discourseMap);assert.equal(mapped.length,1);const mapSlide=mapped[0];assert.equal(mapSlide.activityRole,"whole-text-reading");
assert.deepEqual(mapSlide.discourseMap.nodes.map(n=>n.sourceLineIndices),mapSlide.paragraphs);
assert.deepEqual(mapSlide.discourseMap.nodes.flatMap(n=>n.sourceLineIndices),Array.from({length:12},(_,i)=>i));
assert(mapSlide.discourseMap.nodes.every(n=>n.label&&n.summary&&n.icon));
assert.deepEqual(mapSlide.targetVocabulary,lesson.reader.vocab.map(w=>w.w));
assert.deepEqual(mapSlide.targetStructures,lesson.reader.grammar.map(g=>typeof g==="string"?g:g.g));
const phaseOf=s=>s.lessonTiming?.phase||'';
for(const g of [...vocabulary,...structure]){
 const slides=g.slidePages.map(p=>lesson.slides[p-1]);
 assert(slides.every(Boolean),'valid page index');
 for(const stage of ['呈現','練習','產出']) assert(slides.some(s=>phaseOf(s).includes('・'+stage)),g.title+' missing '+stage);
 const p3=slides.filter(s=>phaseOf(s).includes('・產出'));
 for(const s of p3){assert(s.studentTask||s.questions?.length,'P3 must have an actual output task');if(!s.sourceCoverage)assert.equal(s.lines?.length||0,0,'P3 cannot preload model answers');}
 if(g.kind==='vocabulary'){const p1=slides.find(s=>phaseOf(s).includes('・呈現')),p2=slides.find(s=>phaseOf(s).includes('・練習'));assert.equal(p1.imageId,p2.imageId,'same context P1 and P2');const examples=p1.lines.map(x=>x.zh).join('');for(const w of g.words){assert(examples.includes(w),'P1 all words in connected examples: '+w);for(const s of p3)assert(s.studentTask.includes(w),'P3 instruction identifies every target: '+w);}}
}
for(const [i,s] of lesson.slides.entries()){
 if(s.sceneRequired)assert(lesson.assets[s.imageId]?.mime?.startsWith('image/'),`required scene ${i+1}`);
 for(const q of s.questions||[])assert(q.prompt?.trim()&&typeof q.answer==='string',`invalid question ${i+1}`);
}
for(const s of lesson.slides)if(s.sourceCoverage?.practiceType==='order')assert.equal(s.lines.length,6,'one page contains original introductory paragraph and all five sections');
assert(!lesson.reader.learningPlan.some(g=>(g.slidePages||[]).some(p=>p<1||p>lesson.slides.length)));
console.log('PASS R3 four-module independent production and immutable source/textbook/media, 31 words with independent 3P grouping, 8 structure groups, full prose, variable-length deck.');
