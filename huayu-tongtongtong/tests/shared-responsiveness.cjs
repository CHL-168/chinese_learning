const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../launch.html'));
const app='https://teacher-fixture.test/';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const cx=await browser.newContext({serviceWorkers:'block'}),p=await cx.newPage();
  const errors=[],posts=[];
  let releaseFirst;
  const allowedToReturn=new Promise(r=>{releaseFirst=r});
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.addInitScript(()=>{
   const timeout=AbortSignal.timeout.bind(AbortSignal);
   AbortSignal.timeout=ms=>timeout(ms===30000?1300:ms);
  });
  await cx.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url());
   if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=UTF-8'});
   if(u.origin===new URL(app).origin)return r.fulfill({body:'',contentType:'application/javascript'});
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   if(q.method()==='OPTIONS')return r.fulfill({headers:cors,status:204});
   let response={ok:true,items:[]};
   const name=u.pathname.split('/').at(-1);
   if(name==='token')response={access_token:'fixture',user:{id:'00000000-0000-4000-8000-000000000001'}};
   if(name==='huayu_launch_dashboard')response={allowed:true,units:[],links:[],work:[],learners:[]};
   if(name==='huayu_launch_history'){
    if(q.postDataJSON().p_action==='create'){
     posts.push(q.postDataJSON());
     if(posts.length===1){await allowedToReturn;return r.abort().catch(()=>{});}
     response={id:'00000000-0000-4000-8000-000000000002'};
    }else response={classes:posts.length===2?[{id:'00000000-0000-4000-8000-000000000002',label:'測試班'}]:[],assignments:[],work:[]};
   }
   return r.fulfill({headers:cors,json:response});
  });
  await p.goto(app+'#prepare');await p.locator('#who').fill('fixture@example.test');await p.locator('#pass').fill('fixture-only');await p.locator('#form button').click();
  await p.locator('#prep-accounts').click();
  const name=p.getByLabel('班級名稱',{exact:true}),create=p.getByRole('button',{name:'建立班級',exact:true});
  await name.fill('測試班');await create.click();
  await p.getByText('正在建立班級…',{exact:true}).last().waitFor();
  assert.equal(await create.getAttribute('aria-busy'),'true');
  await create.click();
  await p.locator('#note').getByText(/本次未送出/).waitFor();
  assert.equal(posts.length,1);
  await p.locator('#note').getByText(/回應逾時.*先查看是否已生效/).waitFor();
  releaseFirst();
  assert.equal(await create.getAttribute('aria-busy'),null);
  assert.equal(await name.inputValue(),'測試班');
  assert.equal(posts.length,1,'network timeout does not repeat writes');
  await create.click();
  await p.locator('#note').getByText(/已建立/).waitFor();
  assert.equal(posts.length,2);
  assert.deepEqual(errors,[]);
  console.log('PASS: teacher class creation visible pending/block, request timeout, no duplicate on ambiguous write, input preserved, and manual recovery.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
