// Run: node --test huayu-tongtongtong/tests/gate-edge.test.mjs (Node 20+).
// Isolated Web API handlers; no network, credentials, real materials or database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const functions = ['huayu-azure-tts','huayu-teaching-draft'];
const source = functions.map(name => readFileSync(new URL('../supabase/functions/'+name+'/index.ts',import.meta.url),'utf8'));
const block = code=>code.match(/async function checkTeacherGate[\s\S]*?\/\/ End checkTeacherGate\./)?.[0];
test('both independent edge deployments use the identical gate contract',()=>{
 assert.ok(block(source[0]));
 assert.equal(block(source[0]),block(source[1]));
});
const json=(status,body)=>new Response(JSON.stringify(body),{status});
const cases=[
 ['denied',()=>json(200,false),403,'teacher_required'],
 ['expired',()=>json(401,{}),401,'session_expired'],
 ['forbidden',()=>json(403,{}),403,'teacher_required'],
 ['permission code',()=>json(400,{code:'42501'}),403,'teacher_required'],
 ['actual legacy permission-coded limit',()=>json(403,{code:'42501',message:'Rate cap'}),429,'teacher_or_rate_limit'],
 ['legacy limit',()=>json(400,{message:'Rate cap'}),429,'teacher_or_rate_limit'],
 ['cooldown',()=>json(400,{code:'P0001',message:'cooldown'}),429,'cooldown'],
 ['account cap',()=>json(429,{code:'teacher_limit'}),429,'teacher_limit'],
 ['site cap',()=>json(429,{code:'site_limit'}),429,'site_limit'],
 ['throttle without evidence',()=>json(429,{}),429,'gate_rate_limited'],
 ['transport',()=>{throw Error('offline')},503,'gate_unavailable'],
 ['timeout',()=>{throw new DOMException('slow','TimeoutError')},503,'gate_unavailable'],
 ['DB error',()=>json(500,{message:'Rate cap'}),503,'gate_unavailable'],
 ['unknown DB error',()=>json(400,{message:'db_internal_debug'}),503,'gate_unavailable'],
 ['invalid response',()=>new Response('not json'),503,'gate_unavailable'],
 ['unexpected response',()=>json(200,{ok:true}),503,'gate_unavailable'],
];
for(const [i,name] of functions.entries()){
 const azure=i===0;
 const payload=azure?{text:'你好'}:{action:'slide_language_review',level:'A2',title:'週末',suggestQuestions:true};
 const mode=azure?'tts':'draft';
 const verify=async(gate,provider)=>{
  let handle;const calls=[];
  const fetch=async(url,opts)=>{
   calls.push({url,mode:JSON.parse(url.includes('/rpc/')?opts.body:'{}').p_mode});
   if(calls.length===1)return gate();
   return provider?.();
  };
  vm.runInNewContext(source[i],{Response,TextDecoder,AbortSignal,fetch,Deno:{
   env:{get:k=>k==='SUPABASE_URL'?'https://test.invalid':k==='AZURE_SPEECH_REGION'?'eastasia':'mock'},
   serve:f=>{handle=f}
  }});
  const request=new Request('https://test.invalid/',{method:'POST',headers:{authorization:'Bearer test.unit.only'},body:JSON.stringify(payload)});
  const response=await handle(request);
  assert.deepEqual(calls[0],{url:'https://test.invalid/rest/v1/rpc/huayu_launch_gate',mode});
  assert.equal(calls.length,provider?2:1);
  const result=await response.json();
  assert.doesNotMatch(JSON.stringify(result),/db_internal_debug|sensitiveProviderText/);
  return [response.status,result.code];
 };
 for(const [scenario,gate,status,code] of cases){
  test(name+': '+scenario,async()=>assert.deepEqual(await verify(gate),[status,code]));
 }
 test(name+': upstream limit is not website quota',async()=>{
  assert.deepEqual(await verify(()=>json(200,true),()=>json(429,{error:{message:'sensitiveProviderText'}})),[429,azure?'azure_limit':'upstream_rate_limit']);
 });
 if(!azure)test(name+': upstream billing error is explicit',async()=>{
  assert.deepEqual(await verify(()=>json(200,true),()=>json(429,{error:{code:'insufficient_quota',message:'sensitiveProviderText'}})),[429,'insufficient_quota']);
 });
}
