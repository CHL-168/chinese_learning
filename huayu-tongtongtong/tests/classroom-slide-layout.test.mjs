// Synthetic original A2/B2 regression fixtures; never uses real class data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../launch.html', import.meta.url), 'utf8');
const between = (a,b) => {
 const i=source.indexOf(a),j=source.indexOf(b,i+1);
 assert(i>=0 && j>i, a); return source.slice(i,j);
};
const parts=[
 between('function lessonVocabulary(s){','function slideLanguageCandidates(s){'),
 between('function lessonTrack(s){','function slideMinutes(s){'),
 between('function classroomSlideContent(s,learnerView){','const SLIDE_THEMES='),
];
const htmlEscape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const render=new Function('Q', `
const A=x=>Array.isArray(x)?x:[],T=(x,m=10000)=>String(x??'').trim().slice(0,m);
const LESSON_MODULES=['lex','form','dialog','text','cando'].map(id=>({id})),PPP_RULE_REVISION=3;
const slideGuideVocab=v=>typeof v==='string'?{w:v}:v;
const slideEnglish=(v,source)=>typeof v==='string'&&v!==source&&/[A-Za-z]/.test(v)?v:'';
let classroomProjectionRendering=false;const slideGuideText=(s,zh,py,tr)=>'<span data-test-guide="'+Q(py||'')+'">'+Q(zh)+'<small>'+Q(tr||'')+'</small></span>';
const sceneNeedsImage=s=>s.sceneRequired===true,slideHasImage=s=>!!s.imageId;
const slideAssetId=id=>id||'', slideDirectTitle=s=>s.studentTitle||s.title;
const lessonSourceMarkup=s=>'<details data-book-reader>'+Q(s.sourceText)+'</details>';
const okAudio=x=>!!x,slideGuideControls=()=>'<button data-guide>語言輔助</button>';
const classroomQuestions=(s,{showAnswers})=>'<div data-deck-flow>'+Q(s.questions?.[0]?.prompt||'')+(showAnswers?'<span data-answer>答案</span>':'')+'</div>';
const taskCardMarkup=task=>task?'<div data-task>'+Q(task)+'</div>':'';
`+parts.join('\n')+'return slideMarkup;')(htmlEscape);

const fixture=(phaseId,stage,more={})=>({
 studentTitle:'看一看，說一說',lessonTiming:{phaseId:'ppp-'+phaseId,phase:stage,ruleRevision:3},
 questions:[{prompt:'你怎麼去？',answer:'坐公車。'}],sourceText:'原文資料（測試）',
 ...more
});
test('all scripts parse without executing project login or network',()=>{
 for(const match of source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi))assert.doesNotThrow(()=>new Function(match[1]));
});
test('A2 related vocabulary chips in each teaching step, not one word per slide',()=>{
 for(const stage of ['呈現','練習','產出']){
  const fixtureData=fixture('lex',stage,{vocab:[{w:'公車',py:'gōngchē'},'捷運','走路','公車'],imageId:'a2-asset',lines:[{zh:'我們坐公車去公園。',py:'Wǒmen zuò gōngchē qù gōngyuán.'}]});
  const before=JSON.stringify(fixtureData);
  const markup=render(fixtureData);
  assert.match(markup,/data-huayu-layout="lex"/);
  assert.match(markup,/本組生詞/);
  assert.equal((markup.match(/<li>/g)||[]).length,3);
  assert.match(markup,/data-slide-asset="a2-asset"/);
  assert.match(markup,/我們坐公車去公園。/);
  assert.match(markup,/data-test-guide="gōngchē"/);
  assert.equal(JSON.stringify(fixtureData),before);
 }
});
test('A2 construction marks only explicit source frame and keeps prompt/source',()=>{
 const markup=render(fixture('form','練習',{cx:'[[還是]][選項]',lines:[{zh:'坐公車還是走路？'}]}));
 assert.match(markup,/data-huayu-layout="form"/);
 assert.match(markup,/<span class="cx-fixed">還是<\/span>/);
 assert.match(markup,/class="cx-slot"/);
 assert.match(markup,/你怎麼去？/);assert.match(markup,/原文資料（測試）/);
});
test('A2 dialogue turn order is preserved, learners can reveal text after listening',()=>{
 const markup=render(fixture('dialog','呈現',{lines:[{sp:'小明',zh:'你幾點出門？',voice:'voice-1'},{sp:'小芳',zh:'九點。'},{sp:'小明',zh:'好。'}]}),{learnerView:true});
 assert.match(markup,/data-huayu-layout="dialog"/);assert.match(markup,/聽完再看對話/);
 assert.deepEqual([...markup.matchAll(/data-huayu-role="(\d)"/g)].map(m=>m[1]),['1','2','1']);
 assert.ok(markup.indexOf('你幾點出門？')<markup.indexOf('九點。'));
 assert.match(markup,/voice-1/);assert.doesNotMatch(markup,/data-answer/);
});
test('B2 discourse uses full supplied lines, not an invented dialogue or task',()=>{
 const data=fixture('text','產出',{lines:[{zh:'儘管交通十分便利，居民仍關心生活品質。'},{zh:'因此，市政府必須重新評估政策。'}],studentTask:'換個情況，說明你的想法。',taskCard:'討論新政策'});
 const markup=render(data,{learnerView:true});
 assert.match(markup,/data-huayu-layout="text"/);
 for(const line of data.lines)assert.ok(markup.includes(line.zh));
 assert.match(markup,/換個情況，說明你的想法。/);
 assert.match(markup,/討論新政策/);
 assert.doesNotMatch(markup,/data-huayu-role/);
});
test('required-image withholding and stable asset selectors are retained',()=>{
 const noImage=render(fixture('lex','呈現',{sceneRequired:true}),{learnerView:true});
 assert.match(noImage,/暫未開放/);assert.doesNotMatch(noImage,/你怎麼去？/);
 const image=render(fixture('lex','呈現',{sceneRequired:true,imageId:'asset'}),{learnerView:true});
 assert.match(image,/data-slide-asset-envelope/);assert.match(image,/data-slide-guide-content/);
 assert.match(image,/data-slide-asset-dependent hidden/);assert.match(image,/data-slide-student-title/);
});
test('design style is scoped, responsive, night-aware and exported',()=>{
 assert.match(source,/<style id="huayu-classroom-layout-css">/);
 for(const id of ['form','dialog','text'])assert.ok(source.includes('[data-huayu-layout="'+id+'"]'));
 assert.match(source,/@media\(max-width:800px\)/);
 assert.match(source,/\[data-slide-theme="night"\] \.huayu-classroom-layout/);
 assert.match(source,/\$\('huayu-classroom-layout-css'\)\?\.textContent/);
});
