// Server-only seat gateway. Deploy with gateway JWT verification disabled;
// every learner operation requires an authenticated opaque, encrypted envelope.
// Raw Supabase access/refresh tokens never enter the student's browser. In
// particular, first seat claimant cannot call Auth to reset a fixed password.
const origin='https://chl-168.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'apikey, authorization, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json'}});
const hex64=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const uuid=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
const bytes=(s:string)=>new TextEncoder().encode(s);
const base64=(data:Uint8Array)=>btoa(String.fromCharCode(...data)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unbase64=(s:string)=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));
const actions:Record<string,readonly string[]|null>={
 course_home:null,course_open:null,class_seat_decks:null,class_seat_deck:null,open:null,
 attempts:['session','start','result','repeat'],attempt_progress:null,progress:null,progress_with_choices:null,
 study_learning:['state','route','event'],study_resume:['read','save'],study_media:null,study_audio_asset:['read'],
 item_review:['student_state','student_clip','save_text','save_clip'],exam_group:['preview','commit'],exam_forward:['state','commit','submit'],exam_play:['state','reserve','review'],
 activity_media_asset:['read_study','read_exam','read_reader'],classroom_question:['read','state','answer'],slide_image_asset:['resolve']
};
const tokenless=new Set(['course_home','course_open','class_seat_decks','class_seat_deck']);
async function read(req:Request){
 const stream=req.body?.getReader();if(!stream)return null;
 const parts:Uint8Array[]=[];let size=0;
 while(true){const x=await stream.read();if(x.done)break;size+=x.value.length;if(size>3_000_000){await stream.cancel();throw Error('size');}parts.push(x.value);}
 const buf=new Uint8Array(size);let at=0;for(const p of parts){buf.set(p,at);at+=p.length;}return JSON.parse(new TextDecoder().decode(buf));
}
async function cipher(service:string){return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',bytes('huayu-class-seat-opaque-v1:'+service)),'AES-GCM',false,['encrypt','decrypt']);}
async function seal(service:string,value:unknown){const iv=crypto.getRandomValues(new Uint8Array(12));const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes(origin)},await cipher(service),bytes(JSON.stringify(value)));return base64(iv)+'.'+base64(new Uint8Array(encrypted));}
async function unseal(service:string,token:unknown){
 if(typeof token!=='string'||token.length>16000||!/^[-\w]{16}\.[-\w]+$/.test(token))return null;
 const [iv,body]=token.split('.');try{return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unbase64(iv),additionalData:bytes(origin)},await cipher(service),unbase64(body))));}catch{return null;}
}
const errors:Record<string,string>={unavailable:'座號或班級入口無法使用，請向老師確認。',bound:'這個座號已在另一個裝置登入，請老師解除裝置綁定。',device_other:'這個裝置已綁定本班其他座號，請老師解除裝置綁定。',throttled:'登入次數過多，請稍候再試。',pending:'這個座號正在登入，請稍候再試。'};
Deno.serve(async(req:Request)=>{
 if(req.headers.get('origin')!==origin)return reply({error:'入口不適用。'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply({error:'入口不適用。'},405);
 const url=Deno.env.get('SUPABASE_URL'),service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),pub=Deno.env.get('SUPABASE_ANON_KEY');
 if(!url||!service||!pub)return reply({error:'座號登入服務尚未就緒。'},503);
 async function remote(path:string,body:unknown,token:string=service!,method='POST'){
  const server=token===service;
  return fetch(url+path,{method,headers:{apikey:server?service!:pub!,authorization:'Bearer '+token,'Content-Type':'application/json'},body:method==='GET'?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
 }
 async function post(path:string,body:unknown,token?:string){const r=await remote(path,body,token),data=await r.json().catch(()=>null);if(!r.ok)throw Error('upstream');return data;}
 const rpc=(name:string,data:unknown,token?:string)=>post('/rest/v1/rpc/huayu_launch_'+name,data,token);
 let a;try{a=await read(req)}catch{return reply({error:'資料格式或大小不符。'},400);}
 if(a?.action==='login'){
  if(!hex64(a.token)||!hex64(a.device)||typeof a.seat!=='string'||!/^\d{1,4}$/.test(a.seat)||!Number(a.seat))return reply({error:'請核對班級及座號。'},400);
  let claim='';try{
   const match=await rpc('class_seat_claim',{p_token:a.token,p_seat:a.seat,p_device:a.device});
   if(!match?.ok||!uuid(match.hold)||!uuid(match.student)||!/^h[a-f0-9]{15}@students\.pilot\.test$/.test(match.email))return reply({code:'class_seat_'+(errors[match?.reason]?match.reason:'unavailable'),error:errors[match?.reason]||errors.unavailable},match?.reason==='throttled'?429:403);
   claim=match.hold;
   // Auth administration is exclusively server-side. No e-mail is sent and
   // password, user record and fixed-password login remain unchanged.
   const link=await post('/auth/v1/admin/generate_link',{type:'magiclink',email:match.email});
   if(!/^(?:[a-f0-9]{56}|[a-f0-9]{64})$/.test(link?.hashed_token))throw Error('link');
   const session=await post('/auth/v1/verify',{type:'magiclink',token_hash:link.hashed_token},pub);
   const token=session?.access_token;
   if(typeof token!=='string'||session?.user?.id!==match.student)throw Error('scope');
   const claims=JSON.parse(new TextDecoder().decode(unbase64(token.split('.')[1]||''))),sid=claims.session_id;
   if(!uuid(sid)||claims.sub!==match.student||!Number.isFinite(claims.exp))throw Error('scope');
   const bind=await rpc('class_seat_bind',{p_claim:claim,p_session:sid});
   if(!bind?.ok||bind.student!==match.student||!uuid(bind.classId))throw Error('scope');
   const expires=Math.min(claims.exp*1000,Date.now()+55*60_000);
   if(expires<Date.now()+60_000)throw Error('expired');
   const deviceProof=base64(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(a.device))));
   const opaque=await seal(service,{session:sid,token,expires,deviceProof});
   return reply({ok:true,session:opaque,expires_at:expires,classId:bind.classId,classLabel:bind.classLabel,seat:bind.seat,student:bind.student});
  }catch{
   if(claim)await rpc('class_seat_abandon',{p_claim:claim}).catch(()=>{});
   return reply({error:'暫時無法確認座號登入，請稍後再試；已完成的學習紀錄保留。'},503);
  }
 }
 if(!['rpc','media','logout'].includes(a?.action))return reply({error:'不支援的操作。'},400);
 const scope=await unseal(service,a.session);
 if(!scope||!uuid(scope.session)||typeof scope.token!=='string'||!Number.isFinite(scope.expires)||scope.expires<=Date.now()||!hex64(a.device)||scope.deviceProof!==base64(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(a.device)))))return reply({code:'class_seat_expired',error:'登入已到期，請用原班級連結及座號重新進入。'},401);
 try{
  // No arbitrary RPC/URL/method, no auth mutation, no service-level forwarding
  // of learner requests. Bound session is checked before EVERY request.
  if(await rpc('class_seat_active',{p_session:scope.session})!==true)return reply({code:'class_seat_revoked',error:'班級入口已關閉、裝置已重設或登入已失效，請向老師確認。'},403);
  if(a.action==='logout'){await rpc('class_seat_logout',{p_session:scope.session});return reply({ok:true});}
  if(a.action==='rpc'){
   if(typeof a.rpc!=='string'||!Object.hasOwn(actions,a.rpc)||!a.data||Array.isArray(a.data)||typeof a.data!=='object')return reply({error:'不支援的學生操作。'},403);
   const allowed=actions[a.rpc];if(allowed&&!allowed.includes(a.data.p_action))return reply({error:'不支援的學生操作。'},403);
   if(!tokenless.has(a.rpc)&&!hex64(a.data.p_token))return reply({error:'活動入口不完整。'},400);
   if((a.rpc==='course_home'||a.rpc==='class_seat_decks')&&Object.keys(a.data).length)return reply({error:'不支援的學生操作。'},403);
   if(a.rpc==='course_open'&&(!uuid(a.data.p_link)||Object.keys(a.data).length!==1))return reply({error:'活動入口不完整。'},400);
   if(a.rpc==='class_seat_deck'&&(!uuid(a.data.p_share)||Object.keys(a.data).length!==1))return reply({error:'簡報入口不完整。'},400);
   const upstream=await remote('/rest/v1/rpc/huayu_launch_'+a.rpc,a.data,scope.token);
   const data=await upstream.json().catch(()=>null);
   // Preserve only the SQLSTATE used by caller retry logic; never relay SQL
   // hints, raw auth or stack traces from the hosted service.
   if(!upstream.ok){const code=/^[A-Z0-9]{5}$/.test(data?.code||'')?data.code:undefined;return reply({code,error:upstream.status===403?'沒有這項活動的權限，或入口已關閉。':'學生操作尚未完成，請核對活動狀態。'},upstream.status);}
   return reply(data);
  }
  if(!['huayu-slide-scenes','huayu-activity-media'].includes(a.bucket)||typeof a.path!=='string'||!/^([a-f0-9-]{36})\/([a-f0-9-]{36})\.(jpg|png|webp|mp3|webm|ogg|wav|m4a)$/.test(a.path))return reply({error:'媒體路徑不適用。'},400);
  const upstream=await remote('/storage/v1/object/authenticated/'+a.bucket+'/'+a.path,null,scope.token,'GET');
  const mime=upstream.headers.get('Content-Type')?.split(';')[0]||'';
  if(!upstream.ok||!upstream.body||!(/^(image\/(jpeg|png|webp)|audio\/(mpeg|webm|ogg|wav|x-wav|mp4|x-m4a))$/.test(mime)))return reply({error:'無法讀取此活動媒體。'},upstream.ok?403:upstream.status);
  return new Response(upstream.body,{status:200,headers:{...headers,'Content-Type':mime}});
 }catch{return reply({error:'目前無法確認連線，請稍後再試。'},503);}
});
