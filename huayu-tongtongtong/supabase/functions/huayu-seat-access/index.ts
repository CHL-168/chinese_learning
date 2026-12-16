// Server-only seat activation. Supabase registration remains disabled.
const origin="https://chl-168.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"apikey, authorization, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Content-Type":"application/json","Cache-Control":"no-store"};
const reply=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers});
Deno.serve(async (request:Request)=>{
 if(request.headers.get("origin")!==origin)return reply({error:"入口不適用。"},403);
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(request.method!=="POST")return reply({error:"入口不適用。"},405);
 const url=Deno.env.get("SUPABASE_URL"), service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), pub=Deno.env.get("SUPABASE_ANON_KEY");
 if(!url||!service||!pub)return reply({error:"啟用服務暫時無法使用。"},503);
 const limited=async()=>{const stream=request.body?.getReader();if(!stream)return null;const amounts=[];let n=0;while(true){const x=await stream.read();if(x.done)break;n+=x.value.length;if(n>512){await stream.cancel();return null;}amounts.push(x.value);}const total=new Uint8Array(n);let at=0;for(const x of amounts){total.set(x,at);at+=x.length;}return JSON.parse(new TextDecoder().decode(total));};
 const post=async(path:string,body:unknown,admin=true)=>{
  const key=admin?service:pub;
  const res=await fetch(url+path,{method:"POST",headers:{authorization:"Bearer "+key,apikey:key,"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
  const data=await res.json().catch(()=>null);if(!res.ok){const code=String(data?.error_code||data?.code||"").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,36);throw Error(String(res.status)+" "+code);}return data;
 };
 let keep=false,proof="",seat="",claim="",stage="claim";
 try{const body=await limited();keep=body?.keep===true;proof=typeof body?.proof==="string"?body.proof:"";seat=typeof body?.seat==="string"?body.seat:"";}catch{return reply({error:"請確認個人連結和座號。"},400);}
 if(!/^[0-9a-f]{64}$/.test(proof)||!/^\d{1,4}$/.test(seat)||!Number(seat))return reply({error:"請確認個人連結和座號。"},400);
 const unavailable={error:"座號不符、連結已用過或已失效。請向老師確認或請老師補發。"};
 try{
  const match=await post("/rest/v1/rpc/huayu_launch_seat_claim",{p_token:proof,p_seat:seat});
  if(!match)return reply(unavailable,403);
  if(!/^[0-9a-f-]{36}$/.test(match.hold))return reply(unavailable,403);
  claim=match.hold;
  if(!/^h[0-9a-f]{15}@students\.pilot\.test$/.test(match.email)||!(/^[0-9a-f]{64}$/.test(match.activity)))throw Error("scope");
  stage="generate";
  const link=await post("/auth/v1/admin/generate_link",{type:"magiclink",email:match.email});
  if(!/^(?:[0-9a-f]{56}|[0-9a-f]{64})$/.test(link?.hashed_token))throw Error("missing");
  stage="verify";
  const session=await post("/auth/v1/verify",{type:"magiclink",token_hash:link.hashed_token},false);
  if(session?.user?.id!==match.student||typeof session?.access_token!=="string"||typeof session?.refresh_token!=="string")throw Error("scope");
  stage="finish";
  // Only read the token returned by Auth's server-side verification, never client input.
  const payload=session.access_token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
  const sid=JSON.parse(atob(payload)).session_id;
  if(typeof sid!=="string"||!/^[0-9a-f-]{36}$/i.test(sid))throw Error("scope");
  const scope=await post("/rest/v1/rpc/huayu_launch_seat_bind",{p_claim:claim,p_session:sid,p_keep:keep});
  if(!scope?.until_at)throw Error("expired");
  return reply({kind:scope.kind,until_at:scope.until_at,activity:match.activity,access_token:session.access_token,refresh_token:session.refresh_token,expires_in:session.expires_in});
 }catch(error){
  const message=error instanceof Error&&/^([0-9]{3} [a-zA-Z0-9_-]*|scope|missing|expired)$/.test(error.message)?error.message:"network";
  console.warn("seat_activation_failed",stage,message);
  if(claim)await post("/rest/v1/rpc/huayu_launch_seat_finish",{p_claim:claim,p_ok:false}).catch(()=>{});
  return reply({error:"暫時無法啟用。請稍後再試；如果仍無法進入，請老師補發。"},503);
 }
});
