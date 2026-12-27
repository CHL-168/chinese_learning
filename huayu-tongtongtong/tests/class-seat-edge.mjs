import assert from 'node:assert/strict';
let handler,active=true,claimAnswer,network=[];
const owner='a1000000-0000-4000-8000-000000000001',sid='a1000000-0000-4000-8000-000000000002',hold='a1000000-0000-4000-8000-000000000003',cl='a1000000-0000-4000-8000-000000000004',service='PRIVATE_SERVICE_KEY',pub='public-anon';
const jwt='upstream.'+Buffer.from(JSON.stringify({session_id:sid,sub:owner,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.private-signature';
const env={SUPABASE_URL:'https://fixture.supabase.invalid',SUPABASE_SERVICE_ROLE_KEY:service,SUPABASE_ANON_KEY:pub};
globalThis.Deno={env:{get:k=>env[k]},serve:f=>handler=f};
const response=(s,j)=>new Response(JSON.stringify(j),{status:s,headers:{'Content-Type':'application/json'}});
claimAnswer={ok:true,hold,student:owner,email:'h000000000000001@students.pilot.test'};
globalThis.fetch=async(url,opts)=>{
 const p=new URL(url).pathname,body=opts.body?JSON.parse(opts.body):null,auth=opts.headers.authorization;network.push({p,body,auth,method:opts.method});
 if(p.endsWith('class_seat_claim')){assert.equal(auth,'Bearer '+service);return response(200,claimAnswer);}
 if(p.endsWith('admin/generate_link')){assert.equal(auth,'Bearer '+service);return response(200,{hashed_token:'a'.repeat(64),action_link:'PRIVATE_ACTION_URL'});}
 if(p.endsWith('/verify')){assert.equal(auth,'Bearer '+pub);return response(200,{access_token:jwt,refresh_token:'PRIVATE_REFRESH',user:{id:owner}});}
 if(p.endsWith('class_seat_bind')){assert.equal(auth,'Bearer '+service);assert.deepEqual(body,{p_claim:hold,p_session:sid});return response(200,{ok:true,classId:cl,classLabel:'測試班',student:owner,seat:'1'});}
 if(p.endsWith('class_seat_active')){assert.equal(auth,'Bearer '+service);assert.equal(body.p_session,sid);return response(200,active);}
 if(p.endsWith('class_seat_logout')){assert.equal(auth,'Bearer '+service);active=false;return response(200,true);}
 if(p.endsWith('class_seat_abandon'))return response(200,true);
 assert.equal(auth,'Bearer '+jwt,'Learner requests MUST NOT use service role');
 if(p.endsWith('/course_home'))throw Error('unexpected path');
 if(p.endsWith('huayu_launch_course_home'))return response(200,{items:[]});
 if(p.endsWith('huayu_launch_open'))return response(403,{code:'42501',message:'PRIVATE_SQL_HINT'});
 if(p.startsWith('/storage/v1/object/authenticated/huayu-slide-scenes/'))return new Response(new Uint8Array([0,1,2]),{headers:{'Content-Type':'image/jpeg'}});
 throw Error('Forbidden network operation '+p);
};
await import('../supabase/functions/huayu-class-seat/index.ts');
const send=(body,origin='https://chl-168.github.io')=>handler(new Request('https://fixture.supabase.invalid/functions/v1/huayu-class-seat',{method:'POST',headers:{Origin:origin},body:JSON.stringify({device:'c'.repeat(64),...body})}));
assert.equal((await send({action:'login'},'https://other.invalid')).status,403);assert.equal(network.length,0);
const credentials={action:'login',token:'b'.repeat(64),seat:'1',device:'c'.repeat(64)};
claimAnswer={ok:false,reason:'bound'};assert.equal((await send(credentials)).status,403);assert.equal(network.length,1);claimAnswer={ok:true,hold,student:owner,email:'h000000000000001@students.pilot.test'};network=[];
const login=await (await send(credentials)).json();assert(login.ok);assert(login.session.length>32);assert(!JSON.stringify(login).includes(jwt));assert(!JSON.stringify(login).includes('PRIVATE'));assert.equal(network.length,4);
const session=login.session;network=[];
assert.deepEqual(await (await send({action:'rpc',session,rpc:'course_home',data:{}})).json(),{items:[]});assert.equal(network.length,2);
for(const bad of [{rpc:'dashboard',data:{}},{rpc:'fixed_roster',data:{}},{rpc:'item_review',data:{p_action:'teacher_items',p_token:'b'.repeat(64)}},{rpc:'classroom_question',data:{p_action:'issue',p_token:'b'.repeat(64)}},{rpc:'slide_image_asset',data:{p_action:'register',p_token:'b'.repeat(64)}},{rpc:'course_home',data:{student:'foreign'}},{rpc:'__proto__',data:{}}]){network=[];assert.equal((await send({action:'rpc',session,...bad})).status,403);assert.equal(network.length,1);}
network=[];assert.equal((await send({action:'media',session,bucket:'private-other',path:owner+'/'+sid+'.jpg'})).status,400);assert.equal(network.length,1);
network=[];assert.equal((await send({action:'media',session,bucket:'huayu-slide-scenes',path:owner+'/'+sid+'.jpg'})).status,200);assert.equal(network.length,2);
const denied=await send({action:'rpc',session,rpc:'open',data:{p_token:'b'.repeat(64)}});assert.equal(denied.status,403);assert.equal((await denied.json()).code,'42501');
network=[];const tampered=session.slice(0,20)+(session[20]==='a'?'b':'a')+session.slice(21);assert.equal((await send({action:'rpc',session:tampered,rpc:'course_home',data:{}})).status,401);assert.equal(network.length,0);
assert.equal((await send({action:'rpc',session,device:'d'.repeat(64),rpc:'course_home',data:{}})).status,401);assert.equal(network.length,0);
assert.equal((await send({action:'logout',session})).status,200);network=[];assert.equal((await send({action:'rpc',session,rpc:'course_home',data:{}})).status,403);assert.equal(network.length,1);
console.log('PASS mocked opaque Edge auth, no upstream credentials in browser, strict learner RPC & action allowlist, invalid media/foreign origin/tamper rejected, activity RPC uses learner JWT, active binding rechecked and logout revoked.');
