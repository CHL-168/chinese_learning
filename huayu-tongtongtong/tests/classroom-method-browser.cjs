// Real teacher entry point with fake auth/storage, no live AI or database access.
// Verify each dropdown choice reaches the actual server prompt using one source.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'launch.html'),'utf8'),edge=fs.readFileSync(path.join(root,'supabase/functions/huayu-teaching-draft/index.ts'),'utf8');
const {readInput,makePrompt}=new Function('Deno',edge+'\nreturn {readInput,makePrompt};')({serve(){}});
const site='https://classroom-method.test/',id='44444444-4444-4444-8444-444444444444',methods=['構式型','溝通型','任務型'];
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const observed=await Promise.all(methods.map(async method=>{
  const p=await b.newPage({viewport:{width:1280,height:900}}),errors=[],calls=[];let revision=0,draft=null;
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(16000);
  await p.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url()),op=u.pathname.split('/').pop().replace('huayu_launch_','');
   if(u.href===site)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,site))return;
   if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
   if(q.method()!=='POST'||!u.hostname.endsWith('.supabase.co'))return r.abort();
   const x=q.postDataJSON()||{};let json={ok:true,items:[]},status=200;
   if(op==='token')json={access_token:'fixture',user:{id:'00000000-0000-4000-8000-000000000001'}};
   else if(op==='dashboard')json={allowed:true,units:[],links:[],learners:[],work:[]};
   else if(op==='history')json={classes:[],assignments:[],work:[]};
   else if(op==='snapshot_list'||op==='material_packages')json=[];
   else if(op==='prep_drafts'){
    if(x.p_action==='save'){draft=structuredClone(x.p_data);json={id,revision:++revision};}
    else if(x.p_action==='read')json={id,revision,snapshot:draft};
    else json={items:[]};
   }else if(op==='huayu-teaching-draft'){
    const req=readInput(x);calls.push({raw:x,req,prompt:req?makePrompt(req).prompt:''});
    status=502;json={code:'upstream_unavailable',error:'刻意停止：僅檢核請求及提示，不呼叫生成模型。'};
   }else if(op==='save'||op==='publish')throw Error('Unexpected real write');
   return r.fulfill({status,headers:cors,json});
  });
  await p.goto(site);await p.locator('#who').fill('teacher@example.test');await p.locator('#pass').fill('fixture');await p.locator('#form button').click();await p.locator('#prep-steps').waitFor();
  await p.evaluate(()=>{
   unit.title='寒假計畫';unit.source=['【對話】','小青：你想跟朋友搭公車去公園嗎？','和光：如果下雨，我們就在家看書。','---','【篇章】','寒假我要跟朋友坐公車去公園玩。下午我們一起吃飯。','如果下雨，我們就去圖書館。晚上我們回家。','---','【詞彙】','詞語 | 拼音 | 釋義','公車 | gōngchē | bus','公園 | gōngyuán | park','朋友 | péngyou | friend','---','【語法點】','(一) 如果……就……'].join('\n');
   unit.tbcl='3';unit.level='A2';unit.goals=['能說出計畫','能詢問行程','能改變地點再說'];unit.goal=unit.goals.join('\n');
   syncHeader(true);planOK=true;sourceReview.checked=sourceReview.parts.map(()=>true);unit.sourceChecked=true;
   tbclReview={key:tbclKey(),approved:true,items:[]};syncTBCL();$('approval').checked=true;prepShow(3,false);
  });
  await p.locator('#method').selectOption(method);
  const expected=await p.evaluate(()=>slideMethodBlueprint($('method').value,null,goalRows()).find(x=>x.id==='ppp-lex').slots.find(s=>!s.sourceOnly).teacherStep);
  await p.locator('[data-prep-next="4"]').click();await p.locator('#generate').waitFor();await p.locator('#generate').click();
  await p.waitForFunction(()=>!slideGenerationActive&&document.querySelector('#slide-feedback')?.dataset.state==='error',{}, {timeout:24000});
  A.equal(calls.length,1);const event=calls[0];A.ok(event.req,JSON.stringify(event.raw));
  A.equal(event.req.method,method);A.ok(event.req.phase.instruction.includes('P1 '+expected));A.ok(event.req.phase.slots[0].action.startsWith(expected));A.ok(event.prompt.includes('本課教師選定教學法：'+method));A.ok(event.prompt.includes(expected));A.deepEqual(errors,[]);
  await p.close();return {method,expected,prompt:event.prompt,source:event.req.source,goals:event.req.goals,targets:event.req.phase.targets};
 }));
 A.equal(new Set(observed.map(x=>x.expected)).size,3);A.equal(new Set(observed.map(x=>x.prompt)).size,3);
 A.equal(new Set(observed.map(x=>x.source)).size,1);A.equal(new Set(observed.map(x=>JSON.stringify(x.goals))).size,1);A.equal(new Set(observed.map(x=>JSON.stringify(x.targets))).size,1);
 console.log('PASS: three actual teacher method selections send different concrete activities and server prompts with identical checked source/targets/goals; model not invoked.');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
