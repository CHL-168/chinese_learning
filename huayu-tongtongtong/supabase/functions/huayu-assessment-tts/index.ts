// npm packages are pinned. No text or audio leaves the server except the
// teacher-authored question script sent to the configured OpenAI project.
import WebSocket from 'npm:ws@8.23.2';
import {Mp3Encoder} from 'npm:@breezystack/lamejs@1.2.7';
import {makeHandler,maxMp3} from './core.mjs';

function connect(key:string,model:string) {
 return new WebSocket('wss://api.openai.com/v1/realtime?model='+encodeURIComponent(model),{
  headers:{Authorization:'Bearer '+key},handshakeTimeout:8000,maxPayload:262144,followRedirects:false,perMessageDeflate:false
 });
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
Deno.serve(makeHandler({connect,encode,env:(name:string)=>Deno.env.get(name)}));
