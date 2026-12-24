import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const edge = readFileSync(new URL('../supabase/functions/huayu-teaching-draft/index.ts',import.meta.url),'utf8');
const {readInput,makePrompt,shapeOutput}=new Function('Deno',edge+'\nreturn {readInput,makePrompt,shapeOutput};')({serve(){}});
const source='週末本來約下午兩點，但店還沒有開，因此改成下午三點見面。';
const request=(id, slots, anchor='')=>({action:'slides',level:'A2',tbcl:3,method:'構式型',minutes:20,source,goals:['能說明改約'],phase:{id,label:id,goals:[0],instruction:'依教材設計 QA。',anchor,minutes:slots.length,slots}});
const slot=(step, action='活動')=>({id:'s'+step,step,minutes:1,action,goalIndex:0});
const example={title:'說說新安排',body:'教師操作',studentTask:'用兩句話說明。',sceneDescription:'',questions:[],lines:[],vocab:[]};

test('edge step-specific prompt distinguishes classroom modules and keeps Can-do separate',()=>{
 const cases={
  'ppp-lex':[/問答帶出同組相關詞彙/,/提取、搭配/,/詞組或簡單句回答/],
  'ppp-form':[/先問意義/,/老師換新情境提問.*目標構式回答/,/一至兩個.*重複使用同一構式/],
  'ppp-dialog':[/先不看文本聽.*原對話.*原對話找到線索/,/先逐句跟讀|逐句跟讀.*老師演 A、學生演 B.*老師演 B、學生演 A/,/平行情境/],
  'ppp-text':[/完整原文/,/運用原課文段落回應/,/部分原文篇章結構.*平行情境/]
 };
 for(const [id, expected] of Object.entries(cases)){
  for(let i=1;i<=3;i++){
   const req=readInput(request(id,[slot(i)],'已完成的呈現頁片段'));
   assert.equal(req.phase.anchor,'已完成的呈現頁片段');
   const {prompt,schema}=makePrompt(req);
   assert.match(prompt,expected[i-1],id+' / P'+i);
   assert.match(prompt,/Can-do 回顧在 3P 之外/);
   assert.equal(schema.properties.slidesBySlot.required.join(),'s'+i);
   const result=shapeOutput({slidesBySlot:{['s'+i]:example}},req);
   assert.equal(result.slides[0].studentTask,i===3?example.studentTask:'');
  }
 }
});

test('legacy steps infer stage and ordinary task generation still returns its instruction',()=>{
 const actions=['呈現：P1呈現','練習：P2操練第二輪','產出：P3產出修訂'];
 for(let i=1;i<=3;i++){
  const {step,...previous}=slot(i,actions[i-1]);
  assert.equal(readInput(request('ppp-dialog',[previous])).phase.slots[0].step,i);
 }
 const {step,...normal}=slot(1,'請做任務');
 const generic=readInput(request('task-card',[normal]));
 assert.doesNotMatch(makePrompt(generic).prompt,/Can-do 回顧在 3P 之外/);
 assert.equal(shapeOutput({slidesBySlot:{s1:example}},generic).slides[0].studentTask,example.studentTask);
 assert.equal(readInput(request('ppp-dialog',[slot(4)])),null);
});


test('edge rejects generic practice/production answers when explicit source vocabulary targets supplied',()=>{
 const body=request('ppp-lex',[slot(2),slot(3)]);
 body.source='公園旁邊有 205 大樓，附近還有商場。今天學生討論在公園集合。';
 body.phase.targets=['205 大樓','公園'];
 const req=readInput(body);
 assert.deepEqual(req.phase.targets,['205 大樓','公園']);
 const q=(prompt,answer)=>({prompt,answer});
 const good={...example,questions:[q('你想去哪裡？','我想去公園。')]};
 const bad={...example,questions:[q('你覺得怎麼樣？','很好。')]};
 assert.equal(shapeOutput({slidesBySlot:{s2:bad,s3:good}},req),null);
 assert.equal(shapeOutput({slidesBySlot:{s2:good,s3:bad}},req),null);
 assert.ok(shapeOutput({slidesBySlot:{s2:good,s3:{...good,questions:[q('約在哪裡？','205大樓。')]} }},req));
 body.phase.targets=['教材沒有的詞'];assert.equal(readInput(body),null);
 body.phase.targets=['205 大樓','205大樓'];assert.equal(readInput(body),null);
});

test('teacher-approved original lines are passed to model as source evidence and cannot be fabricated',()=>{
 const body=request('ppp-text',[slot(1),slot(2),slot(3)]);
 body.phase.originalLines=[{sp:'',zh:source}];
 const input=readInput(body);
 assert.deepEqual(input.phase.originalLines,body.phase.originalLines);
 assert.match(makePrompt(input).prompt,/P2 every reference answer must quote a contiguous original phrase/);
 assert.match(makePrompt(input).prompt,/禁止用「呈現／練習／運用/);
 body.phase.originalLines[0].zh='教材沒有的原文。';
 assert.equal(readInput(body),null);
});
