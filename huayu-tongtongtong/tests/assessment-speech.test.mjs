import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {test} from 'node:test';
import {makeHandler,parseTurns,model} from '../supabase/functions/huayu-assessment-tts/core.mjs';
const key=name=>({SUPABASE_URL:'https://test.invalid',SUPABASE_ANON_KEY:'fake-anon',HUAYU_ASSESSMENT_OPENAI_API_KEY:'fake-openai'})[name];
const make=(payload,token='fake.fake.fake')=>new Request('https://example.invalid',{method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify(payload)});
const reply=(body,status=200)=>Response.json(body,{status});
function fixture({gate={ok:true},http=200,transform=s=>s,providerError='',parseModel=model}={}){
 let fetches=0,opens=0,encodes=0,claims=0,close=0;
 const seenVoices=[];
 const handler=makeHandler({env:key,
  fetcher:(url,init)=>{
   fetches++; assert.match(url,/\/huayu_assessment_speech_gate$/);claims=JSON.parse(init.body).p_units;
   return Promise.resolve(reply(gate,http));
  },
  encode:(chunks,rate)=>{
   encodes++;assert.equal(rate,24000);
   assert.equal(chunks.length,claims*2-1);
   if(claims>1)assert.equal(chunks[1].length,28800);
   const b=new Uint8Array(500); b[0]=255;b[1]=251;return b;
  },
  connect:(secret,m)=>{
   opens++;assert.equal(secret,'fake-openai');assert.equal(m,parseModel);
   const ws=new EventEmitter();
   ws.terminate=()=>{close++;};
   const emit=message=>ws.emit('message',JSON.stringify(message));
   ws.send=value=>{
    const a=JSON.parse(value);
    if(a.type==='session.update'){
     seenVoices.push(a.session.audio.output.voice);assert.equal(a.session.audio.output.format.rate,24000);
     queueMicrotask(()=>emit({type:'session.updated'}));
    }else if(a.type==='response.create'){
     const script=JSON.parse(a.response.input[0].content[0].text);
     queueMicrotask(()=>{
      if(providerError){emit({type:'error',error:{code:providerError}});return;}
      emit({type:'response.created',response:{id:'audio-id'}});
      emit({type:'response.output_audio.delta',response_id:'audio-id',delta:Buffer.alloc(4000,5).toString('base64')});
      emit({type:'response.output_audio_transcript.done',response_id:'audio-id',transcript:transform(script)});
      emit({type:'response.done',response:{id:'audio-id',status:'completed'}});
     });
    }
   };
   queueMicrotask(()=>emit({type:'session.created'}));return ws;
  }
 });
 return {handler,seenVoices,count:()=>({fetches,opens,encodes,claims,close})};
}
test('two role tracks become one reviewed MP3; one separate quota reservation',async()=>{
 const f=fixture(),res=await f.handler(make({turns:[{text:'你要做什麼？',voice:'male'},{text:'我要去旅行。',voice:'female'}]}));
 assert.equal(res.status,200);
 const json=await res.json();
 assert.match(json.audio,/^data:audio\/mpeg;base64,/);
 assert.equal(json.provider,'openai');
 assert.deepEqual(f.seenVoices,['cedar','marin']);
 assert.deepEqual(f.count(),{fetches:1,opens:2,encodes:1,claims:2,close:2});
});
test('wrong transcript is not encoded or returned as audio',async()=>{
 const f=fixture({transform:s=>s.replace('不','很')});
 const res=await f.handler(make({text:'我不想去。'}));
 assert.equal(res.status,422);
 assert.equal((await res.json()).code,'assessment_tts_script_mismatch');
 assert.equal(f.count().encodes,0);
});
test('permission, rejected quota and outage are distinct and no provider is opened',async()=>{
 for(const [gate,http,status,code] of [
  [{code:'42501'},400,403,'assessment_tts_forbidden'],
  [{},401,401,'assessment_tts_auth'],
  [{},500,503,'assessment_tts_gate_unavailable'],
  [{code:'assessment_tts_teacher_limit'},200,429,'assessment_tts_teacher_limit'],
  [{code:'assessment_tts_site_limit'},200,429,'assessment_tts_site_limit'],
  [{code:'assessment_tts_cooldown'},200,429,'assessment_tts_cooldown']
 ]){
  const f=fixture({gate,http}),res=await f.handler(make({text:'週末計畫'}));
  assert.equal(res.status,status);assert.equal((await res.json()).code,code);assert.equal(f.count().opens,0);
 }
});
test('OpenAI billing/provider errors are not site quota',async()=>{
 const f=fixture({providerError:'insufficient_quota'}),res=await f.handler(make({text:'週末計畫'}));
 assert.equal(res.status,429);assert.equal((await res.json()).code,'assessment_tts_openai_billing');
});
test('raw request is bounded and accepts only known role voices',async()=>{
 const f=fixture();
 for(const payload of [{text:'片'.repeat(551)},{text:'有用詞語',voice:'random'},{text:'？…'},{turns:Array(9).fill({text:'看',voice:'female'})},{text:'真'.repeat(9000)}]){
  assert.equal(parseTurns(payload).length,0);
  assert.equal((await f.handler(make(payload))).status,400);
 }
 assert.equal((await f.handler(make({text:'看'},'bad'))).status,401);
 assert.equal(f.count().fetches,0);
});
