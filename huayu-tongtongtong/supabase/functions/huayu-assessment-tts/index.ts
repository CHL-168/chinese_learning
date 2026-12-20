// npm packages are pinned. No text or audio leaves the server except the
// teacher-authored question script sent to the configured OpenAI project.
import {Mp3Encoder} from 'npm:@breezystack/lamejs@1.2.7';
import {makeHandler,maxMp3} from './core.mjs';

// Keep the long-lived key on the server; WebSocket uses a short-lived token.
function connect(key:string,model:string) {
 const events=new Map<string,Function>();
 const controller=new AbortController();let socket:WebSocket|undefined;let stopped=false;
 const fire=(event:string,...v:unknown[])=>{if(!stopped)events.get(event)?.(...v)};
 const fault=(code:string)=>fire('message',JSON.stringify({type:'error',error:{code}}));
 const timer=setTimeout(()=>controller.abort(),6500);
 void (async()=>{try{
  const r=await fetch('https://api.openai.com/v1/realtime/client_secrets',{
   method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify({expires_after:{anchor:'created_at',seconds:30},session:{type:'realtime',model}}),
   redirect:'error',signal:controller.signal
  });
  const data=await r.json().catch(()=>null);if(stopped)return;
  if(!r.ok){const supplied=data?.error?.code||data?.error?.type;
   if(['insufficient_quota','billing_hard_limit_reached','billing_not_active'].includes(supplied))return fault(supplied);
   return fault(r.status===429?'rate_limit_exceeded':r.status===401||r.status===403?'authentication_error':'provider_unavailable');}
  const credential=data?.value;
  if(typeof credential!=='string'||!/^[a-zA-Z0-9_-]{12,2048}$/.test(credential))return fault('authentication_error');
  socket=new WebSocket('wss://api.openai.com/v1/realtime?model='+encodeURIComponent(model),['realtime','openai-insecure-api-key.'+credential]);
  socket.addEventListener('error',()=>fire('error'));socket.addEventListener('close',()=>fire('close'));
  socket.addEventListener('message',e=>{if(typeof e.data!=='string'||e.data.length>262144)return fire('error');fire('message',e.data)});
 }catch{fire('error')}finally{clearTimeout(timer)}})();
 return {on:(event:string,cb:Function)=>events.set(event,cb),send:(value:string)=>socket!.send(value),terminate:()=>{stopped=true;clearTimeout(timer);controller.abort();try{socket?.close()}catch{}events.clear()}};
}
function encode(chunks:Uint8Array[],rate:number) {
 // Use one encoder so dialogue is a single portable track, with no legacy
 // WAV-assembly cap; 48kbps mono fits 52 seconds under 345 KB.
 const encoder=new Mp3Encoder(1,rate,48);
 const output=new Uint8Array(maxMp3+1);let end=0;
 function collect(data:Int8Array|Uint8Array){
  if(end+data.byteLength>maxMp3)throw Object.assign(new Error('mp3 size'),{code:'assessment_tts_size'});
  output.set(data,end);end+=data.byteLength;
 }
 for(const raw of chunks){
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
  for(let start=0;start<raw.byteLength;start+=2304){
   const size=Math.min(raw.byteLength-start,2304)/2;
   const samples=new Int16Array(size);
   for(let i=0;i<size;i++)samples[i]=view.getInt16(start+i*2,true);
   collect(encoder.encodeBuffer(samples));
  }
 }
 collect(encoder.flush());
 return output.subarray(0,end);
}
Deno.serve(makeHandler({connect,encode,env:(name:string)=>Deno.env.get(name==='HUAYU_ASSESSMENT_OPENAI_API_KEY'?'OPENAI_API_KEY':name)}));
