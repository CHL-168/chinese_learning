import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../launch.html',import.meta.url),'utf8');
function loadReader(){
 const ctx={T:(x,n=800)=>typeof x==='string'?x.trim().slice(0,n):'',A:x=>Array.isArray(x)?x:[],okAudio:()=>false};
 vm.createContext(ctx);
 const extract=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j)};
 vm.runInContext(extract('function splitTeacherUnits','function cleanedOCR')+extract('function readMaterialUnit','function reviewSourceSections')+
 extract('function materialCardKind','function shortMaterialLabel')+extract('function vocabularyReview','// Presentation only:')+
 extract('function studyBookHeading','function activeStudyReader'),ctx);
 return src=>JSON.parse(JSON.stringify(ctx.readApprovedStudy({sourceChecked:true,source:src})));
}
const reader=loadReader(), prose='市場附近有公園。這裡的商場很方便。';
const core=['No.   生詞   漢語拼音   詞性   英文翻譯','1   公園   gōngyuán   N   park','2   商場   shāngchǎng   N   mall'].join('\n');
const supplement=['No.   生詞   漢語拼音   英文翻譯','1   205   大樓   èr líng wǔ dàlóu   building 205'].join('\n');
const exercise=['(一) 對話練習','A：你想去哪裡？','B：我想去公園。'].join('\n');
const teacher=['活動指引：分組討論','教師：請回答問題。','學生：我們開始吧。'].join('\n');
test('bare OCR supplemental heading and teacher activity preserve separate origins and original prose',()=>{
 for(const heading of ['補充詞彙','補充 詞彙 ：','【補充詞彙】']){
  const source=['一、課文',prose,'二、生詞',core,heading,supplement,'三、語法點','( 一 ) 因為……所以……','四、課後練習',exercise,'五、課堂活動：',teacher].join('\n');
  const result=reader(source).reader;
  assert.deepEqual(result.vocab.map(x=>[x.w,x.origin]),[['公園','core'],['商場','core'],['205 大樓','supplement']]);
  assert.equal(result.lines.map(x=>x.zh).join(''),prose);
  assert.equal(result.lines.filter(x=>x.sp).length,0);
  assert.deepEqual(result.grammar,['因為……所以……']);
  assert.ok(source.includes(exercise)&&source.includes(teacher));
 }
});
test('teacher activity card and warmup never become fallback dialogue; actual dialogue remains',()=>{
 const source=['【暖身活動】',teacher,'---','【篇章】',prose,'---','【課後練習】',exercise,'---','【教師活動】',teacher,'---','【對話】','甲：我們去公園。','乙：好。'].join('\n');
 const result=reader(source).reader;
 assert.deepEqual(result.lines.map(x=>[x.sp,x.zh]),[['','市場附近有公園。'],['','這裡的商場很方便。'],['甲','我們去公園。'],['乙','好。']]);
 assert.ok(source.includes(exercise)&&source.includes(teacher));
});
