import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../launch.html',import.meta.url),'utf8');
const start=source.indexOf('async function verifyAssessmentSpeechMedia(');
const end=source.indexOf('async function assessmentSpeech(',start);
assert.ok(start>=0&&end>start);
const blob=new Blob([Uint8Array.of(73,68,51,...new Uint8Array(24))],{type:'audio/mpeg'});
const helper=new Function('activityAssetSource','validateActivityMedia',source.slice(start,end)+'\nreturn verifyAssessmentSpeechMedia;')(
 data=>{if(data!=='valid')throw Error('bad base64'); return blob;},
 async b=>{assert.equal(b.type,'audio/mpeg');assert.ok(b.size>16);}
);
async function run(response,input='valid'){
 let revoked=0,requested=0,cleared=0;
 const probe={readyState:0,duration:NaN,removeAttribute(){cleared++;this.src='';},load(){
  if(!this.src)return;
  queueMicrotask(()=>{
   if(response==='ok'){this.readyState=2;this.duration=2;this.onloadeddata?.();}
   if(response==='error')this.onerror?.();
   if(response==='header-only'){this.readyState=1;this.duration=2;this.onloadeddata?.();}
  });
 }};
 let error;
 try{await helper(input,{createAudio:()=>probe,createUrl:b=>{assert.equal(b,blob);requested++;return 'blob:local-assessment';},
 revokeUrl:url=>{assert.equal(url,'blob:local-assessment');revoked++;},timeoutMs:20});}
 catch(e){error=e;}
 return {error,revoked,requested,cleared};
}
for(const [mode,pattern] of [['ok',null],['error',/無法解碼/],['header-only',/逾時/],['timeout',/逾時/]]){
 const a=await run(mode);if(pattern)assert.match(a.error?.message,pattern);else assert.equal(a.error,undefined);
 assert.deepEqual([a.requested,a.revoked,a.cleared],[1,1,1]);
}
const malformed=await run('ok','broken');assert.match(malformed.error?.message,/格式/);assert.equal(malformed.requested,0);
assert.match(source,/const audio=await assessmentSpeech\(parts\),voiceId=await storeActivityMedia\(audio,\{scope:'exam'\}\)/);
assert.match(source,/if\(d!==unit\|\|before!==JSON.stringify\(script\(\)\)\|\|!panel.isConnected\)throw/);
console.log('PASS: generated assessment audio Blob readiness, decode failure, partial load, timeout, malformed response, and existing storage/save guards');
