const origin="https://chl-168.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"apikey, authorization, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Content-Type":"application/json","Cache-Control":"no-store","Referrer-Policy":"no-referrer"};
const reply=(d:unknown,status=200)=>new Response(JSON.stringify(d),{status,headers});
const uuid=(s:unknown):s is string=>typeof s==="string"&&/^[a-f0-9-]{36}$/.test(s);
function password(){
 // 90 bits, grouped for manual entry, free of confusable characters.
 const table="abcdefghijkmnpqrstuvwxyz23456789";
 const bytes=crypto.getRandomValues(new Uint8Array(18));
 return Array.from(bytes,(b)=>table[b&31]).join("").match(/.{6}/g)!.join("-");
}
Deno.serve(async (req:Request)=>{
 if(req.headers.get("origin")!==origin)return reply({error:"入口不適用。"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"入口不適用。"},405);
 const auth=req.headers.get("authorization")||"";
 if(!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(auth)||auth.length>8192)return reply({error:"需要教師登入。"},401);
 const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),pub=Deno.env.get("SUPABASE_ANON_KEY");
 if(!url||!service||!pub)return reply({error:"帳號服務尚未就緒。"},503);
 async function call(path:string,body:unknown,{admin=false,method="POST"}={}){
  const r=await fetch(url+path,{method,headers:{apikey:(admin?service:pub)!,authorization:admin?"Bearer "+service:auth,"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
  const d=await r.json().catch(()=>null);if(!r.ok)throw Error(String(r.status));return d;
 }
 let args;
 try{
  const reader=req.body?.getReader();if(!reader)return reply({error:"資料不完整。"},400);
  let n=0,parts:Uint8Array[]=[];for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>1024){await reader.cancel();return reply({error:"資料過長。"},413)}parts.push(value)}
  const buffer=new Uint8Array(n);let at=0;for(const v of parts){buffer.set(v,at);at+=v.length}
  args=JSON.parse(new TextDecoder().decode(buffer));
 }catch{return reply({error:"資料不完整。"},400)}
 if(!uuid(args?.class)||!/^[1-9][0-9]{0,3}$/.test(args?.seat??""))return reply({error:"請核對班級與座號。"},400);
 const reset=args.action==="reset",seatOnly=args.action==="create_seat";
 if(!reset&&((args.action!=="create"&&!seatOnly)||!Number.isInteger(args.size)||args.size<1||args.size>100))return reply({error:"每班可建立 1 至 100 人。"},400);
 if(reset&&!/^h[a-f0-9]{15}$/.test(args.code??""))return reply({error:"請先確認原本的帳號。"},400);
 const roster="/rest/v1/rpc/huayu_launch_fixed_roster", finish="/rest/v1/rpc/huayu_launch_fixed_finish";
 let lease:string|undefined;
 try{
  const saved=await call(roster,{p_class:args.class,p_action:reset?"reset":"reserve",p_seat:args.seat,...(reset?{p_code:args.code}:{p_size:args.size})});
  if(saved?.existing)return reply({existing:true});
  if(saved?.pending)return reply({error:"這個座號正在處理，請待處理完成。"},409);
  const pw=password();
  if(reset){
   if(!uuid(saved?.id))throw Error("scope");
   const changed=await call("/auth/v1/admin/users/"+saved.id,{password:pw},{admin:true,method:"PUT"});
   if(changed?.id!==saved.id)throw Error("scope");
   return reply({seat:args.seat,code:args.code,password:pw});
  }
  if(!uuid(saved?.lease)||!uuid(saved?.reservation)||!/^h[a-f0-9]{15}$/.test(saved?.code||""))throw Error("scope");
  lease=saved.lease as string;
  const email=saved.code+"@students.pilot.test",admin={admin:true};
  const pendingAuth=()=>call("/rest/v1/rpc/huayu_launch_fixed_pending_auth",{p_lease:lease},admin);
  let who=await pendingAuth();
  if(!who){
   // If the response is lost, only the exact reserved Auth identity is eligible
   // for reuse. A pre-existing unrelated account is never changed.
   try {const newUser=await call("/auth/v1/admin/users",{email,password:pw,email_confirm:true,app_metadata:{fixed_reservation:saved.reservation}},admin);who=newUser?.id}
   catch{who=await pendingAuth();if(!uuid(who))throw Error("awaiting registration")}
   if(!uuid(who)||who!==await pendingAuth())throw Error("scope");
   // Reset below also covers the ambiguous-response recovery.
  }
  if(!uuid(who))throw Error("scope");
  const changed=await call("/auth/v1/admin/users/"+who,{password:pw},{admin:true,method:"PUT"});
  if(changed?.id!==who)throw Error("scope");
  const committed=await call(finish,{p_lease:lease},admin);
  if(committed?.id!==who)throw Error("scope");
  return reply(seatOnly?{seat:args.seat,created:true}:{seat:args.seat,code:saved.code,password:pw});
 }catch(e){
  if(lease&&e instanceof Error&&e.message!=="awaiting registration")await call(finish,{p_lease:lease,p_reset:true},{admin:true}).catch(()=>{});
  return reply({error:reset?"無法確認重設是否完成。原有紀錄不變；請稍後重新確認或重設。":"無法建立這個座號。請核對舊紀錄是否已配對，或稍後再試；已完成的帳號會保留。"},e instanceof Error&&e.message==="401"?401:409);
 }
});
