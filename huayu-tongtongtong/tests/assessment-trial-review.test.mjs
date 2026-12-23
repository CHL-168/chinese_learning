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
