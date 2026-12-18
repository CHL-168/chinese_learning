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
const numbered=(row,ids)=>({...row,sentences:lines,evidenceIds:ids,stimulus:'不得採用的替代短文',evidence:['不得採用的假證據']});
const good=numbered(make(),[1,2]), bad=numbered({...make(),prompt:'最可能是什麼原因？'},[1,9]);
replies=[{exam:[good,bad]},{exam:[{...make(),slot:2,prompt:'為什麼學生沒有搭原本的船？',stimulus:'不可套用的改寫',evidenceIds:[1,2]}]}];
const before=calls.length;
r=await request(two);assert.equal(r.status,200);
let rebuilt=await r.json();
assert.equal(rebuilt.draft.exam.length,2);
assert.equal(rebuilt.recovery.repaired,1);
assert.equal(rebuilt.draft.exam[0].prompt,good.prompt);
assert.equal(rebuilt.draft.exam[0].stimulus,frozen);
assert.equal(rebuilt.draft.exam[1].stimulus,frozen);
assert.match(rebuilt.draft.exam[1].reason,/小船最後一班下午三點開出.*下課後抵達碼頭已是四點/);
assert.ok(rebuilt.draft.exam.every(x=>!x.reason.includes('假證據')));
const newCalls=calls.slice(before);
assert.equal(newCalls.length,3);
assert.match(newCalls[1].body.messages[0].content,/先建立 sentences，再選 evidenceIds/);
assert.deepEqual(JSON.parse(newCalls[2].body.messages[1].content).slots.map(x=>x.slot),[2]);
assert.equal(JSON.parse(newCalls[2].body.messages[1].content).source,undefined);
replies=[{exam:[good,bad]},{exam:[{...make(),slot:2,evidenceIds:[1,1]}]}];
r=await request(two);assert.equal(r.status,200);
rebuilt=await r.json();
assert.equal(rebuilt.draft.exam.length,1);
assert.equal(rebuilt.draft.exam[0].prompt,good.prompt);
assert.deepEqual(rebuilt.recovery.issues,[{slot:2,reason:'引用的原句編號不存在或重複'}]);
const detail=numbered({...make(),level:undefined,type:undefined,tocflType:undefined,answer:'0',prompt:'最後一班船幾點開出？',skill:'detail'},[1]);
replies=[{exam:[detail]}];r=await request({...b2,examBatch:{...b2.examBatch,allowPartial:true,hasInference:true}});
assert.equal(r.status,200);
assert.match((await r.json()).draft.exam[0].reason,/【明示資訊】.*小船最後一班下午三點開出/);
console.log('PASS: numbered citations on first pass, rejected out-of-range IDs, exact recovery, preserved valid rows and one-item resume.');
