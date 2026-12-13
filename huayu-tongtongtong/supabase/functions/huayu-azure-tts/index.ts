// Teacher-only Azure Speech adapter. Credentials never leave Supabase.
const origin="https://chl-168.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"OPTIONS, POST","Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Vary":"Origin"};
const say=(status,body)=>new Response(JSON.stringify(body),{status,headers});
const voiceList={female:"zh-TW-HsiaoChenNeural",male:"zh-TW-YunJheNeural",alternate:"zh-TW-HsiaoYuNeural"};
const textValue=x=>typeof x==="string"?x.trim():"";
const esc=x=>x.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
const xmlChars=t=>!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/u.test(t);
function buildSsml(turns){
 return '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-TW">'+turns.map(({text,voice},i)=>'<voice name="'+voiceList[voice]+'">'+(i?'<break time="600ms"/>':'')+'<prosody rate="-5%">'+esc(text)+'</prosody></voice>').join('')+'</speak>';
}
function readTurns(input){
 if(!input||typeof input!=="object"||Array.isArray(input))return [];
 if(Array.isArray(input.turns)){
  if(input.turns.length<2||input.turns.length>14)return [];
  const t=input.turns.map(x=>({text:textValue(x?.text),voice:x?.voice}));
  return t.every(x=>x.text&&x.text.length<=550&&xmlChars(x.text)&&Object.hasOwn(voiceList,x.voice))&&t.reduce((n,x)=>n+x.text.length,0)<=550?t:[];
 }
 const text=textValue(input.text),voice=input.voice??"female";
 return text&&text.length<=550&&xmlChars(text)&&Object.hasOwn(voiceList,voice)?[{text,voice}]:[];
}
async function boundedBody(stream,max){
 const r=stream?.getReader();if(!r)throw Error("empty");
 let size=0;const chunks=[];
 try{
  while(true){const v=await r.read();if(v.done)break;size+=v.value.byteLength;if(size>max){await r.cancel().catch(()=>{});throw Error("limit")}chunks.push(v.value)}
 }finally{r.releaseLock()}
 if(!size)throw Error("empty");
 const joined=new Uint8Array(size);let offset=0;for(const v of chunks){joined.set(v,offset);offset+=v.byteLength}return joined;
}
function mp3Audio(bytes){
 if(bytes.length<256||!(bytes[0]===73&&bytes[1]===68&&bytes[2]===51)&&!(bytes[0]===255&&(bytes[1]&224)===224))return "";
 let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return "data:audio/mpeg;base64,"+btoa(binary);
}
async function azureSpeech(req){
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return say(405,{error:"請使用 POST。"});
 if(req.headers.has("origin")&&req.headers.get("origin")!==origin)return say(403,{error:"請從正式教師工作台開啟語音工具。"});
 const authorization=req.headers.get("authorization")||"";
 if(!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/i.test(authorization))return say(401,{error:"請先登入教師工作台。"});
 let turns;
 try{turns=readTurns(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await boundedBody(req.body,12000))));}catch{return say(400,{error:"語音資料無法讀取。"});}
 if(!turns.length)return say(400,{error:"請提供可朗讀的文字（最多 550 字）與有效角色。"});
 const base=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),key=Deno.env.get("AZURE_SPEECH_KEY");
 // Original huayu-beike defaults to the Azure East Asia Speech resource.
 const region=(Deno.env.get("AZURE_SPEECH_REGION")||"eastasia").trim().toLowerCase();
 if(!base||!anon||!key||!/^[a-z0-9]{4,32}$/.test(region))return say(503,{error:"Azure 語音尚未設定。既有音檔不變。"});
 try{
  const gate=await fetch(base+"/rest/v1/rpc/huayu_launch_gate",{method:"POST",headers:{Authorization:authorization,apikey:anon,"Content-Type":"application/json"},body:JSON.stringify({p_mode:"tts"}),signal:AbortSignal.timeout(8000),redirect:"error"});
  if(!gate.ok){const j=await gate.json().catch(()=>null);return j?.message==="Rate cap"?say(429,{error:"已達教師或全站用量上限，既有音檔不變。"}):say(403,{error:"需要教師權限。"});}
  if(await gate.json()!==true)return say(403,{error:"需要教師權限。"});
  const r=await fetch("https://"+region+".tts.speech.microsoft.com/cognitiveservices/v1",{method:"POST",headers:{"Ocp-Apim-Subscription-Key":key,"Content-Type":"application/ssml+xml","X-Microsoft-OutputFormat":"audio-24khz-96kbitrate-mono-mp3","User-Agent":"All-in-One-Mandarin"},body:buildSsml(turns),signal:AbortSignal.timeout(19000),redirect:"error"});
  if(!r.ok){
   await r.body?.cancel().catch(()=>{});
   if(r.status===401||r.status===403)return say(502,{error:"Azure 未接受金鑰或語音資源區域，既有音檔不變。",code:"azure_auth"});
   if(r.status===429)return say(429,{error:"Azure 語音暫時達上限，既有音檔不變。",code:"azure_limit"});
   return say(502,{error:"Azure 語音未完成，既有音檔不變。",code:"azure_upstream"});
  }
  let audio;
  try{audio=mp3Audio(await boundedBody(r.body,345000));}catch{return say(413,{error:"Azure 生成音檔超過目前 345 KB 上限，既有音檔不變。"});}
  if(!audio)return say(502,{error:"Azure 未回傳可播放的 MP3，既有音檔不變。"});
  return say(200,{audio,provider:"azure",voices:turns.map(t=>voiceList[t.voice])});
 }catch{return say(502,{error:"Azure 語音暫未完成，既有音檔不變。"});}
}
Deno.serve(azureSpeech);
