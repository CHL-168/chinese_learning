import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../launch.html',import.meta.url),'utf8');
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const pre="const A=v=>Array.isArray(v)?v:[],T=(x,n=1200)=>typeof x==='string'?x.trim().slice(0,n):'',normalizeWord=s=>String(s??'').normalize('NFKC').replace(/\\s+/g,'').trim(),grammarFormKey=s=>normalizeWord(s).replace(/[～…]/g,'');const aliasesFor=r=>[r[1],r[3]].filter(Boolean);const lessonAlreadyTeachesGrammar=(p,s)=>s.includes(p);const sceneNeedsImage=()=>false,slideDirectTitle=s=>s.title,activeStudyReader=d=>d.study?.[0]?.reader,STUDY_MATERIAL_FIELDS={focus:'提示',practice:'練習',transfer:'換情境'};";
const {localTbclOptions,tbclAnalysisSources,tbclAnalysisMatch,tbclPatternTraces}=new Function(pre+slice('const TBCL_TASK_ROUTES=','async function requestTBCL')+slice('const TBCL_ANALYSIS_PHASES=','function makeTbclAnalysis')+'return {localTbclOptions,tbclAnalysisSources,tbclAnalysisMatch,tbclPatternTraces};')();
const catalog={words:[[1,'取消','3',''],[2,'改天','3',''],[3,'有空','2',''],[4,'見面','4',''],[5,'下雨','2','']],grammar:[[1,'如果……就……','3','如果下雨，我們就改約。'],[2,'要是……就……','3','要是下雨，我們就改約。']]};
const opts=localTbclOptions(catalog,'教材已教如果……就……，課文提過下雨。',['規劃週末活動與備案'],3,['休閒、娛樂'],{words:['取消'],grammar:['如果……就……']},[],new Set([1,2]));
assert.ok(opts.items.some(x=>x.name==='改天'));assert.ok(!opts.items.some(x=>['取消','見面','下雨','如果……就……'].includes(x.name)));assert.ok(opts.review.includes('下雨'));
const d={study:[{prompt:'用「改天」說一句話。',stimulus:'可以改天再去。',example:'可以改天再去。',reader:{lines:[{zh:'我們改天再去。',voice:'not counted'}]}}]};
const sr=tbclAnalysisSources('study',d);const words=tbclAnalysisMatch(sr,[{word:'改天'}]);assert.equal(words.get('改天').count,3);assert.equal(words.get('改天').tasks.size,1);
const g=tbclPatternTraces('如果……就……',[{text:'如果下雨，我們就改約。'},{text:'如果下雨呢？'}]);assert.equal(g.strong.length,1);
const weak=tbclPatternTraces('還是',[{text:'你還是來了。'}]);assert.equal(weak.strong.length,0);assert.equal(weak.possible.length,1);

const punct=tbclPatternTraces('首先，……，其次，……',[
 {slot:0,text:'首先，我會查資料；其次，我會比較來源。',role:'input'},
 {slot:1,text:'其次要比較來源，首先要查資料。',role:'input'},
 {slot:2,text:'首先，我會查資料。其次，我會比較來源。',role:'input'},
 {slot:3,text:'用「首先……其次……」說說你的想法。',role:'practice'},
 {slot:4,text:'首先，……，其次，……',role:'expected'},
 {slot:5,text:'首先確定時間，其次選擇交通工具。',role:'expected'}
]);assert.equal(punct.strong.length,1);assert.equal(punct.possible.length,0);assert.equal(punct.tasks.size,1);assert.equal(punct.expected.length,1);assert.equal(punct.manual,false);
for(const [pattern,example] of [['總之，……','總之，我們要合理使用科技。'],['……，甚至……','他會用電腦，甚至能上線上課。'],['……，因此……','他喜歡上網，因此每天查資料。']]){
 const one=tbclPatternTraces(pattern,[{slot:0,text:example,role:'input'},{slot:1,text:'用「'+pattern+'」回答。',role:'practice'},{slot:2,text:example,role:'expected'}]);
 assert.equal(one.strong.length,0);assert.equal(one.possible.length,1);assert.equal(one.expected.length,0);assert.equal(one.manual,true);assert.equal(one.tasks.size,1);
}
const exactWord=tbclAnalysisMatch([{slot:40,text:'請用目標詞語下載、學習和影片，說說你為什麼喜歡下載教學影片。',role:'practice'},{slot:41,text:'請用目標詞語來回答下載的問題。',role:'practice'},{slot:40,text:'用目標詞語下載說一句話。',role:'practice'}],[{word:'下載'}]).get('下載');
assert.deepEqual([...exactWord.tasks],[40]); // only explicitly named term; duplicate task slot stays one
console.log('PASS: punctuation-aware grammar anchors, formula/expected separation, conservative single markers, and exact target-word practice.');
console.log('PASS: official capped nonduplicate candidates, repeated playback/text not double counted, production evidence and ambiguous grammar flagged.');
