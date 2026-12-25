import assert from 'node:assert/strict';

let handler, gate = [200,true], reply, replies = [], calls = [];
globalThis.Deno = {
  env: {get(name) { return name === 'SUPABASE_URL' ? 'https://supabase.fixture' : 'synthetic-server-key'; }},
  serve(fn) { handler=fn; }
};
globalThis.fetch=async (url, opts)=>{
  const body=JSON.parse(opts.body);
  calls.push({url, body});
  if(url.includes('/rest/'))return Response.json(gate[1],{status:gate[0]});
  return Response.json({choices:[{message:{content:JSON.stringify(replies.length?replies.shift():reply)}}]});
};
await import('../supabase/functions/huayu-exam-batch/index.ts');
const token='Bearer fixture.this.is.a.mock.session';
function request(data,{origin='https://chl-168.github.io',authorization=token}={}){
 return handler(new Request('https://supabase.fixture/functions/v1/huayu-exam-batch',{
  method:'POST',headers:{Origin:origin,Authorization:authorization,'Content-Type':'application/json'},body:JSON.stringify(data)
 }));
}
const source='原始教材：搭火車去臺南參觀文化古蹟。'.repeat(720)+'這是原文最後一句，不會因為前面超過 8500 字而截斷。';
const batch={type:'reading',subtype:'b-read-cloze',count:4,optionCount:4,band:'B',tbcl:'5',goals:['讀懂四項行程規劃'],group:true,avoid:[],revision:''};
const data={source,level:'B2',tbcl:'5',approved:true,examBatch:batch};
const original='我們從高鐵站轉乘公車。為了避免塞車，導遊建議提前出發；下午安排古蹟導覽，讓遊客了解當地歷史。遇到雨天，就改去市立博物館。';
const targets=['轉乘','提前','導覽','博物館'];
reply={passage:original,exam:[3,4,1,2].map(slot=>({slot,target:targets[slot-1],options:['改期',targets[slot-1],'退票','參訪'],reason:'測試用理由。'}))};
assert.equal((await request(data,{origin:'https://unexpected.test'})).status,403);
assert.equal((await request(data,{authorization:''})).status,401);
assert.equal((await request({...data,level:'B1'})).status,400);
assert.equal((await request({...data,examBatch:{...batch,group:false}})).status,400);
assert.equal((await request({...data,examBatch:{...batch,count:15}})).status,400);
assert.equal((await request({...data,approved:false})).status,400);
assert.equal(calls.length,0);
gate=[400,{code:'P0001',message:'site_limit'}];
let check=await request(data);
assert.equal(check.status,429);assert.equal((await check.json()).code,'site_limit');
assert.equal(calls.filter(x=>x.url.includes('api.openai.com')).length,0);
gate=[403,{code:'42501'}]; assert.equal((await request(data)).status,403);
gate=[200,true];check=await request(data);
assert.equal(check.status,200);const rows=(await check.json()).draft.exam;assert.equal(rows.length,4);assert.ok(rows.every(q=>q.stimulus===rows[0].stimulus));assert.equal(rows[0].prompt,'第〔1〕空應填入哪一項？');assert.equal(rows[3].answer,1);
assert.equal(rows[0].stimulus.replace(/〔(\d+)〕/g,(_,i)=>rows[+i-1].options[rows[+i-1].answer]),original);
const callsGood=calls.slice(-2);
assert.deepEqual(callsGood[0].body,{p_mode:'draft'});
const [{content:system},{content:payload}]=callsGood[1].body.messages;
assert.match(system,/完整 passage 和恰好 4 題/);
assert.doesNotMatch(system,/至少一題/);
assert.equal(JSON.parse(payload).source,source);
assert.equal(JSON.parse(payload).goals[0],batch.goals[0]);
reply.exam[0].options=['甲','乙','丙','丁'];assert.equal((await request(data)).status,422);
reply.exam[0].options=['甲','乙','丙',targets[2]];reply.passage=original+'另外加導覽。';assert.equal((await request(data)).status,422);
reply={random:[1,2,3]};assert.equal((await request(data)).status,502);
console.log('PASS: scoped paper-edge provider contract, long source untruncated, typed feature gate, disabled invalid/unauthorized requests, no short mixed fallback.');

reply={passage:original,exam:[3,4,1,2].map(slot=>({slot,target:targets[slot-1],options:['改期',targets[slot-1],'退票','參訪'],reason:'測試用理由。'}))};
reply.exam[0].options=['甲','乙','丙','丁'];
let r=await request(data);assert.equal(r.status,422);assert.match((await r.json()).error,/第 3 空.*原詞/);
const e1='小船最後一班下午三點開出',e2='下課後抵達碼頭已是四點';
const b2={...data,examBatch:{...batch,subtype:'b-read-comprehension',count:1,group:false}};
const make=()=>({type:'reading',level:'B2',tocflType:'b-read-comprehension',stimulus:e1+'，但學生'+e2+'。',prompt:'可以推斷學生為什麼改變行程？',options:['沒有趕上當天的小船','因為原訂班次停駛','因為碼頭不再售票','因為必須提早返校'],answer:0,reason:'抵達時間晚於末班。',skill:'inference',evidence:[e1,e2],distractorWhy:['','沒有停駛','沒提到售票','沒提到返校']});
reply={exam:[make()]};r=await request(b2);assert.equal(r.status,200);assert.match((await r.json()).draft.exam[0].reason,/【推論】.*原文線索.*干擾選項/);
reply.exam[0].options[0]=e2;r=await request(b2);assert.equal(r.status,422);assert.match((await r.json()).error,/直接從原文/);
reply={exam:[make()]};reply.exam[0].evidence=[e1,e1];r=await request(b2);assert.equal(r.status,422);assert.match((await r.json()).error,/不重疊/);
reply={exam:[make()]};reply.exam[0].skill='detail';r=await request(b2);assert.equal(r.status,422);assert.match((await r.json()).error,/題型標記不符/);
console.log('PASS: exact cloze slot diagnostics; B2 evidence, copied answer and inference-label gates.');



const two={...b2,examBatch:{...b2.examBatch,count:2,allowPartial:true}};
const lines=[e1+'。','學生'+e2+'。','他們只好改搭公車。'],frozen=lines.join('');
const slot=(n,row,ids)=>({...row,slot:n,evidenceIds:ids,stimulus:'不得採用的替代短文',evidence:['不得採用的假證據']});
const first={passages:[{sentences:lines},{sentences:lines}]};
replies=[first,{exam:[slot(1,make(),[1,2]),slot(2,{...make(),prompt:'為什麼學生沒有搭原本的船？'},[1,2])]}];
const before=calls.length;
r=await request(two);assert.equal(r.status,200);
let rebuilt=await r.json();
assert.equal(rebuilt.draft.exam.length,2);
assert.equal(rebuilt.draft.exam[0].stimulus,frozen);
assert.equal(rebuilt.draft.exam[1].stimulus,frozen);
assert.match(rebuilt.draft.exam[1].reason,/小船最後一班下午三點開出.*下課後抵達碼頭已是四點/);
assert.ok(rebuilt.draft.exam.every(x=>!x.reason.includes('假證據')));
const newCalls=calls.slice(before);
assert.equal(newCalls.length,3);
assert.match(newCalls[1].body.messages[0].content,/不要寫題目/);
const questionRequest=JSON.parse(newCalls[2].body.messages[1].content);
assert.deepEqual(questionRequest.slots[0].citations,lines.map((quote,i)=>({id:i+1,quote})));
assert.equal(questionRequest.slots[0].forceInference,true);
assert.equal(questionRequest.source,undefined);
replies=[first,{exam:[slot(1,make(),[1,2]),slot(2,make(),[1,2,9])]}];
r=await request(two);assert.equal(r.status,200);
rebuilt=await r.json();
assert.equal(rebuilt.draft.exam.length,1);
assert.deepEqual(rebuilt.recovery.issues,[{slot:2,reason:'引用的原句編號不存在或重複'}]);
const detail={...make(),level:undefined,type:undefined,tocflType:undefined,answer:'0',prompt:'最後一班船幾點開出？',skill:'detail'};
replies=[{passages:[{sentences:lines}]},{exam:[slot(1,detail,['1'])]}];
r=await request({...b2,examBatch:{...b2.examBatch,allowPartial:true,hasInference:true}});
assert.equal(r.status,200);
assert.match((await r.json()).draft.exam[0].reason,/【明示資訊】.*小船最後一班下午三點開出/);
console.log('PASS: locked passage and original sentence IDs provided before first question, strict evidence checks, partial preservation and one-question continuation.');

// Band B reading's repair response has a separate validator from ordinary
// authorNotes (which already supports the wrong-only ordered array). Exercise
// only explicit, unambiguous shapes; no wrong-option reason may be synthesized.
const b1={...data,level:'B1',tbcl:'4',examBatch:{...b2.examBatch,tbcl:'4',count:1,allowPartial:true,assessmentPrinciples:1,hasInference:true,revision:'第 1 題：每個干擾選項都要說明可排除的理由'}};
const b1Row={...detail,slot:1,answer:1,prompt:'最後一班船幾點開出？',options:['下午五點','下午三點','上午九點','下午四點'],reason:'末班船下午三點開出。',skill:'detail',evidenceIds:[1]};
const reasons=['文中不是下午五點','','學生抵達時間不是上午九點','下午四點是抵達碼頭的時間，不是開船時間'];
async function b1Repair(row){replies=[{passages:[{sentences:lines}]},{exam:[row]}];return request(b1);}
for(const why of [reasons,[reasons[0],reasons[2],reasons[3]],{A:reasons[0],B:'',C:reasons[2],D:reasons[3]},{a:reasons[0],c:reasons[2],d:reasons[3]}]){
 const checked=await b1Repair({...b1Row,slot:'1',distractorWhy:why});assert.equal(checked.status,200);
 const out=(await checked.json()).draft.exam[0];assert.equal(out.level,'B1');assert.equal(out.answer,1);assert.equal(out.stimulus,frozen);assert.deepEqual(out.authorNotes.distractorRationales,reasons);assert.deepEqual(out.authorNotes.evidence,[lines[0]]);assert.match(out.reason,/【明示資訊】/);
}
const repairFormat=calls.at(-1).body.response_format;
assert.equal(repairFormat.type,'json_schema');assert.equal(repairFormat.json_schema.strict,true);
const repairFields=repairFormat.json_schema.schema.properties.exam.items;
assert.ok(repairFields.required.includes('reason'));assert.equal(repairFields.additionalProperties,false);
assert.deepEqual(repairFields.properties.distractorWhy.required,['A','B','C','D']);
const questionRepair=JSON.parse(calls.at(-1).body.messages[1].content);assert.equal(questionRepair.revision,b1.examBatch.revision);assert.equal(questionRepair.slots[0].forceInference,false);assert.match(calls.at(-1).body.messages[0].content,/A、B、C、D/);
{
 const alias={...b1Row};delete alias.distractorWhy;alias.authorNotes={distractorRationales:[reasons[0],reasons[2],reasons[3]]};
 const checked=await b1Repair(alias);assert.equal(checked.status,200);assert.deepEqual((await checked.json()).draft.exam[0].authorNotes.distractorRationales,reasons);
}
for(const why of [[reasons[0],reasons[2]],['',reasons[2],reasons[3]],[reasons[0],'',reasons[2],''],{A:reasons[0],B:'',C:reasons[2]}, {A:reasons[0],a:reasons[0],C:reasons[2],D:reasons[3]}, {0:reasons[0],2:reasons[2],3:reasons[3]}, {A:reasons[0],C:reasons[2],D:' '}, '只有總解析',null]){
 const checked=await b1Repair({...b1Row,distractorWhy:why});assert.equal(checked.status,422);assert.match((await checked.json()).error,/每個干擾選項都要說明可排除的理由/);
}
{
 const invalid=await b1Repair({...b1Row,slot:'01',distractorWhy:reasons});assert.equal(invalid.status,422);assert.match((await invalid.json()).error,/未取得對應的題目/);
 const wrongEvidence=await b1Repair({...b1Row,distractorWhy:reasons,evidenceIds:[9]});assert.equal(wrongEvidence.status,422);assert.match((await wrongEvidence.json()).error,/原句編號不存在/);
 const copied={...make(),slot:1,distractorWhy:['','停駛未提','未提售票','未提返校'],evidenceIds:[1,2],options:[e2,'其他','更多','不同']};
 const bad=await b1Repair(copied);assert.equal(bad.status,422);assert.match((await bad.json()).error,/直接從原文/);
}
for(const reason of ['', undefined, ' ']){
 const bad=await b1Repair({...b1Row,reason,distractorWhy:reasons});assert.equal(bad.status,422);
 assert.match((await bad.json()).error,/缺少正解理由/);
}
console.log('PASS B1 single-item rationale shapes, exact reasons and source/level preserved, malformed/incomplete reasons rejected, slot and retry diagnostic, evidence and inference gates unchanged.');

// The same numbered evidence contract now applies to B1 listening dialogue,
// so original spoken lines are copied by the server, never paraphrased by AI.
const b1Dialogue={...b1,examBatch:{...b1.examBatch,type:'listening',subtype:'b-list-dialogue',count:1,optionCount:4,group:false,revision:'線索未逐字出現在學生作答材料'}};
const dialogue={type:'listening',tocflType:'b-list-dialogue',level:'B1',turns:[{speaker:'male',line:'我的手機快沒電了。'},{speaker:'female',line:'我有充電器可以借你。'},{speaker:'male',line:'謝謝你，我先充電再查資料。'}],evidenceTurnIds:[2,3],prompt:'男子接下來要做什麼？',options:['借充電器充電','去商店買手機','馬上回家','把資料印出來'],answer:0,reason:'先借充電器，接著查資料。',authorNotes:{targetSkill:'理解計畫順序',sourceProvenance:'教材主題／新編情境',distractorRationales:['','未提購買手機','未提回家','未提印資料'],evidence:['AI 臆造的線索不可採用']},stimulus:'AI 臆造的替代講稿不可採用'};
reply={exam:[dialogue]};r=await request(b1Dialogue);assert.equal(r.status,200);let drawn=(await r.json()).draft.exam[0];
assert.equal(drawn.level,'B1');assert.equal(drawn.stimulus,dialogue.turns.map(t=>(t.speaker==='male'?'男生：':'女生：')+t.line).join('\n'));assert.deepEqual(drawn.authorNotes.evidence,dialogue.turns.slice(1).map(t=>t.line));assert(!JSON.stringify(drawn).includes('臆造'));
assert.match(calls.at(-1).body.messages[0].content,/B1.*TBCL 第 4 級/);assert.match(calls.at(-1).body.messages[0].content,/系統直接採用所選 line 原文/);assert.equal(JSON.parse(calls.at(-1).body.messages[1].content).revision,b1Dialogue.examBatch.revision);
for(const bad of [{evidenceTurnIds:[0]},{evidenceTurnIds:[4]},{evidenceTurnIds:[2,2]},{level:'B2'},{turns:[dialogue.turns[0],dialogue.turns[0]]},{turns:[{speaker:'female',line:'女生：我有充電器。'},dialogue.turns[0]]},{authorNotes:{...dialogue.authorNotes,distractorRationales:['','','','']}}]){
 reply={exam:[{...dialogue,...bad}]};r=await request(b1Dialogue);assert.equal(r.status,200);let failed=await r.json();assert.deepEqual(failed.draft.exam,[]);assert.equal(failed.recovery.issues.length,1);
}
const b2Dialogue={...b1Dialogue,level:'B2',tbcl:'5',examBatch:{...b1Dialogue.examBatch,tbcl:'5'}};
reply={exam:[{...dialogue,level:'B2'}]};r=await request(b2Dialogue);assert.equal(r.status,200);drawn=(await r.json()).draft.exam[0];assert.equal(drawn.level,'B2');assert.deepEqual(drawn.authorNotes.evidence,dialogue.turns.slice(1).map(t=>t.line));assert.match(calls.at(-1).body.messages[0].content,/B2.*TBCL 第 5 級/);
console.log('PASS B1/B2 dialogue evidence copied solely by numbered spoken line; reject bad IDs/roles/level/rationales; B2 route preserved.');
