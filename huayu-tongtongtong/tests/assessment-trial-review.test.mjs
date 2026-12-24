import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../launch.html',import.meta.url),'utf8');
const code=html.slice(html.indexOf('function testPaperCall(p){'),html.indexOf('async function examTry(p){'));
const voice='data:audio/wav;base64,AA==';
const context={structuredClone,crypto,A:v=>Array.isArray(v)?v:[],activityMediaId:()=>false,ExamRules:{pace:()=>({plays:2})}};
const make=vm.runInNewContext(code+'\ntestPaperCall',context);
test('teacher local mock keeps keys and media review locked until submit',async()=>{
 const q={type:'listening',tocflType:'a-list-dialogue-text',options:['A','B','C','D'],prompt:'試題',stimulus:'未交卷不得顯示的原稿',reason:'解析',evidence:'線索',answer:2,audio:voice};
 const rpc=make({items:[q],policy:'first',weights:[35,35,30],mode:'quick',band:'A'});
 const {id}=await rpc('begin');
 const item=await rpc('item',id,0);
 assert.equal(item.stimulus,undefined);assert.equal(item.answer,undefined);assert.equal(item.reason,undefined);
 await assert.rejects(rpc('feedback',id));await assert.rejects(rpc('review-media',id,0));
 await rpc('play',id,0);await rpc('play',id,0);await assert.rejects(rpc('play',id,0));
 await rpc('answer',id,0,{choice:1});await rpc('submit',id);
 const r=await rpc('feedback',id);assert.equal(r.items[0].selected,1);assert.equal(r.items[0].answer,2);assert.equal(r.items[0].correct,false);assert.equal(r.items[0].stimulus,q.stimulus);
 assert.equal((await rpc('review-media',id,0)).audio,voice);
});
test('skipped question is listed, without assigning a fabricated selected answer',async()=>{
 const q={type:'reading',tocflType:'a-read-comprehension',options:['甲','乙','丙','丁'],prompt:'題幹',stimulus:'原文',reason:'解析',answer:1};
 const rpc=make({items:[q,{...q,prompt:'第二題'}],policy:'first',weights:[35,35,30],mode:'quick',band:'A'});
 const {id}=await rpc('begin');await rpc('skip',id,0);await rpc('answer',id,1,{choice:1});await rpc('submit',id);
 const r=await rpc('feedback',id);assert.equal(r.items[0].skipped,true);assert.equal(r.items[0].selected,null);assert.equal(r.items[0].correct,false);assert.equal(r.scores.reading.total,2);assert.equal(r.scores.reading.correct,1);assert.equal(r.skipped,1);
});

test('Band B three blanks keep each independent four-choice order and an all-or-none local answer transaction',async()=>{
 const items=Array.from({length:3},(_,j)=>({type:'reading',tocflType:'b-read-cloze',group:'G1',source:'unit',stimulus:'原文有三空',prompt:'空格'+(j+1),options:['甲','乙','丙','丁'].map(v=>v+j),reason:'教師解析',answer:1}));
 const rpc=make({items,policy:'first',weights:[35,35,30],mode:'quick',band:'B'});
 const {id}=await rpc('begin');
 const g=await rpc('group-preview',id,1);
 assert.equal(g.available,true);assert.equal(g.first,0);assert.equal(g.last,2);
 // The preview was requested at blank 2; its legacy top-level options refer to that blank.\n assert.equal(JSON.stringify(g.options),JSON.stringify(items[1].options));
 assert.deepEqual(JSON.parse(JSON.stringify(g.rows.map(r=>r.options))),items.map(q=>q.options));
 assert.equal(JSON.stringify(g.rows.map(r=>r.n)),JSON.stringify([0,1,2]));
 assert.ok(g.rows.every(r=>!('answer' in r)&&!('reason' in r)&&!('evidence' in r)));
 await assert.rejects(rpc('group-answer',id,0,{choices:[0,1]}));
 await assert.rejects(rpc('group-answer',id,1,{choices:[0,1,2]}));
 await assert.rejects(rpc('submit',id),'no partial transaction may save an answer');
 await rpc('group-answer',id,0,{choices:[1,1,1]});
 await rpc('submit',id);
 const r=await rpc('feedback',id);assert.equal(r.scores.reading.correct,3);assert.equal(r.scores.reading.total,3);
});
test('Band A five blanks reject mixed order and duplicate choices; complete groups skip together',async()=>{
 const items=Array.from({length:5},(_,j)=>({type:'reading',tocflType:'a-read-complete',group:'G1',source:'unit',stimulus:'一篇文章〔1〕〔2〕〔3〕〔4〕〔5〕',prompt:'空格'+(j+1),options:['甲','乙','丙','丁','戊','己'],reason:'解析',answer:j}));
 const p={policy:'first',weights:[35,35,30],mode:'quick',band:'A'};
 const wrongOrder=make({...p,items:items.map((q,i)=>i===1?{...q,options:['乙','甲','丙','丁','戊','己']}:q)});
 const a=await wrongOrder('begin');assert.equal((await wrongOrder('group-preview',a.id,0)).available,false);
 const ok=make({...p,items});
 const b=await ok('begin');assert.equal((await ok('group-preview',b.id,0)).unique,true);
 await assert.rejects(ok('group-answer',b.id,0,{choices:[0,0,2,3,4]}));
 await ok('group-skip',b.id,0);await ok('submit',b.id);const f=await ok('feedback',b.id);
 assert.equal(f.skipped,5);assert.equal(f.scores.reading.total,5);assert.ok(f.items.every(x=>x.skipped&&x.selected===null));
 assert.match(html,/renderExamGroupChoices\(cols,options,group\.unique,'q20-matrix-',attempt\.answers\)/);assert.match(html,/q20-matrix-next/);
});

test('classic radio cards keep option order and saved choice, escape textbook text and hide answers',()=>{
 const start=html.indexOf('function renderExamGroupChoices('),end=html.indexOf('function teacher(',start);
 const render=vm.runInNewContext(html.slice(start,end)+'\nrenderExamGroupChoices',{Q:x=>String(x??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))});
 const content=render([{n:2,prompt:'選擇 <內容>',answer:0},{n:3,prompt:'第二題'}],['一','二','三','四','五','六'],true,'teacher-',{2:5});
 assert.equal((content.match(/<fieldset class="exam-group-question"/g)||[]).length,2);
 assert.equal((content.match(/type="radio"/g)||[]).length,12);
 assert.match(content,/選擇 &lt;內容&gt;/);
 assert.match(content,/name="teacher-2" value="5" checked/);
 assert.equal((content.match(/ checked/g)||[]).length,1);
 assert.match(content,/每個選項只限使用一次/);assert.doesNotMatch(content,/<table|answer:|正解/);
});
