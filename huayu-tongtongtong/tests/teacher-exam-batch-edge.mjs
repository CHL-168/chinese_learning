import assert from 'node:assert/strict';

let handler, gate = [200,true], reply, calls = [];
globalThis.Deno = {
  env: {get(name) { return name === 'SUPABASE_URL' ? 'https://supabase.fixture' : 'synthetic-server-key'; }},
  serve(fn) { handler=fn; }
};
globalThis.fetch=async (url, opts)=>{
  const body=JSON.parse(opts.body);
  calls.push({url, body});
  if(url.includes('/rest/'))return Response.json(gate[1],{status:gate[0]});
  return Response.json({choices:[{message:{content:JSON.stringify(reply)}}]});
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
reply={passageSegments:['我們','去臺南，','參觀古蹟，','用餐，','回家。'],exam:[3,4,1,2].map(slot=>({slot,options:['從','再','先','就'],answer:slot-1,reason:'測試用理由。'}))};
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
assert.equal(check.status,200);const rows=(await check.json()).draft.exam;assert.equal(rows.length,4);assert.ok(rows.every(q=>q.stimulus==='我們〔1〕去臺南，〔2〕參觀古蹟，〔3〕用餐，〔4〕回家。'));assert.equal(rows[0].prompt,'第〔1〕空應填入哪一項？');assert.equal(rows[3].answer,3);
const callsGood=calls.slice(-2);
assert.deepEqual(callsGood[0].body,{p_mode:'draft'});
const [{content:system},{content:payload}]=callsGood[1].body.messages;
assert.match(system,/passageSegments 恰好 5 個片段，exam 恰好 4 題/);
assert.doesNotMatch(system,/至少一題/);
assert.equal(JSON.parse(payload).source,source);
assert.equal(JSON.parse(payload).goals[0],batch.goals[0]);
reply.exam[0].slot=4;assert.equal((await request(data)).status,422);reply.exam[0].slot=3;reply.passageSegments.pop();assert.equal((await request(data)).status,422);
reply={random:[1,2,3]};assert.equal((await request(data)).status,502);
console.log('PASS: scoped paper-edge provider contract, long source untruncated, typed feature gate, disabled invalid/unauthorized requests, no short mixed fallback.');
