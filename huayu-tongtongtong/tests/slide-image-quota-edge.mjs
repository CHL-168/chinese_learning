import assert from 'node:assert/strict';
let handler,gateReply,providerReply,network=[];
const env={SUPABASE_URL:'https://fixture.supabase.invalid',SUPABASE_ANON_KEY:'fixture-anon',OPENAI_API_KEY:'fixture-key'};
globalThis.Deno={env:{get:k=>env[k]},serve:fn=>handler=fn};
globalThis.fetch=async(url,opts)=>{
 network.push({url:String(url),body:JSON.parse(opts.body)});
 if(String(url).includes('/rpc/'))return gateReply();
 return providerReply();
};
await import('../supabase/functions/huayu-slide-media/index.ts');
const response=(n,j,h={})=>new Response(JSON.stringify(j),{status:n,headers:h});
const send=(headers={})=>handler(new Request('https://fixture.supabase.invalid/functions/v1/huayu-slide-media',{
 method:'POST',headers:{Authorization:'Bearer a.b.c',Origin:'https://chl-168.github.io',...headers},body:JSON.stringify({action:'image',scene:'測試情境',confirmed:true})
}));
async function run(g,p,code,status,retry,calls){
 network=[];gateReply=g;providerReply=p;
 const r=await send(),body=await r.json();
 assert.equal(r.status,status);assert.equal(body.code,code);assert.equal(body.retry_after_ms,retry);assert.equal(network.length,calls);
 assert.ok(!JSON.stringify(body).includes('PRIVATE'));
 return body;
}
const good=()=>response(200,true),noProvider=()=>{throw Error('Provider should never run');};
await run(()=>response(403,{code:'42501',message:'Rate cap'}),noProvider,'site_gate_unclear',429,undefined,1);
await run(()=>response(400,{code:'P0001',message:'Rate cap'}),noProvider,'site_gate_unclear',429,undefined,1);
await run(()=>response(400,{code:'P0001',message:'teacher_limit'},{'retry-after':'3600'}),noProvider,'teacher_limit',429,3600000,1);
await run(()=>response(429,{code:'site_limit'},{'retry-after-ms':'60000'}),noProvider,'site_limit',429,60000,1);
await run(()=>response(429,{code:'cooldown'},{'retry-after':'2.25'}),noProvider,'cooldown',429,2250,1);
await run(()=>response(401,{}),noProvider,'session_expired',401,undefined,1);
await run(()=>response(500,{}),noProvider,'gate_unavailable',503,undefined,1);
await run(good,()=>response(429,{error:{code:'rate_limit_exceeded',message:'PRIVATE edge metadata'}},{'retry-after':'20'}),'provider_rate_limit',429,20000,2);
await run(good,()=>response(429,{error:{type:'insufficient_quota',code:'credit_balance_exhausted',message:'PRIVATE account'}},{'retry-after':'20'}),'credit_balance_exhausted',429,undefined,2);
await run(good,()=>response(429,{error:{type:'insufficient_quota',code:'api_key_spend_limit_exceeded'}}),'api_key_spend_limit_exceeded',429,undefined,2);
await run(good,()=>response(429,{error:{code:'other_unknown'}}),'provider_limit_unclear',429,undefined,2);
await run(good,()=>response(503,{error:{code:'server_is_overloaded'}},{'retry-after':'4'}),'provider_unavailable',503,4000,2);
await run(good,()=>{throw new DOMException('PRIVATE','TimeoutError');},'provider_timeout',504,undefined,2);
const successful=await run(good,()=>response(200,{data:[{b64_json:'UklGRk3q'}]}),undefined,200,undefined,2);
assert.equal(successful.image,'data:image/webp;base64,UklGRk3q');
const stylePrompt=network[1].body.prompt;for(const word of ['black outlines','pure white','negative space','visual clutter','hatching','textures','three comparison panels','line thickness consistent','classroom projection size'])assert(stylePrompt.includes(word),'missing visual-style contract: '+word);
assert.equal(network[1].body.n,1);assert.equal(network[1].body.output_format,'webp');
assert.equal((await send({Origin:'https://wrong.invalid'})).status,403);
console.log('PASS mocked Edge: app gate vs OpenAI quota/credit/key limits vs rate, Retry-After, no provider calls after local rejection/no automatic retries, no upstream error leakage');
