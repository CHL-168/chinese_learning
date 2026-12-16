const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const base=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(base,'launch.html'));
const vendor=fs.readFileSync(path.join(base,'vendor/pinyin-pro-3.29.5.js'));
const app='https://teacher-fixture.test';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
const source='小美和小林星期六想去公園。他們打算早上九點在車站見面，再一起搭公車。小林問：「如果下雨，去哪裡？」小美說：「我們去圖書館吧。」';
const unit={slides:[],sourceMeta:[{label:'課文',pageStart:1,pageEnd:1}],title:'合成教材｜週末去哪裡',source,sourceChecked:true,goal:'能說出週末見面的時間與地點',goals:['能說出週末見面的時間與地點'],level:'A2',tbcl:'3',minutes:50,method:'任務型',exam:[{type:'reading',prompt:'原題保留',stimulus:source,options:['公園','郵局'],answer:0,correct:0}],study:[{prompt:'你打算去哪裡？',stimulus:'星期六早上。',example:'我想去圖書館。'}]};
const scenarios=[
 [401,{},/登入已失效/],
 [403,{},/教師權限/],
 [429,{code:'cooldown'},/請求間隔過短/],
 [429,{code:'teacher_limit'},/這個教師帳號的 24 小時用量已達上限/],
 [429,{code:'site_limit'},/全站 24 小時用量已達上限/],
 [429,{code:'insufficient_quota'},/AI 服務回報帳務額度不可用/],
 [429,{code:'teacher_or_rate_limit'},/目前查到的教師與全站用量未達上限/],
 [429,{code:'teacher_or_rate_limit'},/目前無法確認是額度或請求間隔/,true],
 [503,{code:'gate_unavailable'},/出題服務暫時異常/],
 [0,{},/無法連到出題服務/],
];
(async()=>{
 const b=await chromium.launch({ ...(process.env.HUAYU_TEST_CHROMIUM?{executablePath:process.env.HUAYU_TEST_CHROMIUM}:{}),args:['--no-sandbox']});
 try{
  const c=await b.newContext({serviceWorkers:'block'}),p=await c.newPage();
  p.setDefaultTimeout(9000);let idx=0,reads=0,translations=0,batchPrompt='',fatal=[];
  p.on('pageerror',e=>fatal.push(e.message));
  p.on('dialog',async d=>{if(d.message().includes('AI 請求')){batchPrompt=d.message();await d.dismiss();}else await d.accept();});
  await c.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url());
   if(u.origin===app)return r.fulfill({body:u.pathname.includes('/vendor/')?vendor:html,contentType:u.pathname.includes('/vendor/')?'application/javascript':'text/html; charset=UTF-8'});
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   if(q.method()==='OPTIONS')return r.fulfill({headers:cors,status:204});
   const n=u.pathname.split('/').pop();
   let d={ok:true};
   if(n==='token')d={access_token:'fixture-only'};
   if(n==='huayu_launch_dashboard')d={allowed:true,units:[{id:'fixture-course',title:unit.title}],learners:[],links:[],work:[]};
   if(n==='huayu_launch_history')d={classes:[],assignments:[],work:[]};
   if(n==='huayu_launch_reload')d=unit;
   if(n==='huayu_launch_rate_status'){reads++;d={teacher:scenarios[idx-1]?.[3]?100:53,teacher_limit:100,site:100,site_limit:500,cooldown_ms:0};}
   if(n==='huayu-teaching-draft'){translations++;}
   if(n==='huayu-launch'){
    const row=scenarios[idx++];
    if(row){const [status,data]=row;return status?r.fulfill({status,headers:cors,json:data}):r.abort();}
    d={draft:{exam:[{type:'reading',prompt:'新題套用',stimulus:source,options:['甲','乙'],correct:0,answer:0}]}};
   }
   return r.fulfill({headers:cors,json:d});
  });
  await p.goto(app+'/#courses');
  await p.locator('#who').fill('fixture@example.test');await p.locator('#pass').fill('fixture-only');await p.locator('#form button').click();
  await p.getByRole('button',{name:'開啟課程',exact:true}).click();
  await p.getByRole('link',{name:/學習評量/}).click();
  for(const [,,label] of scenarios){
   await p.click('#exam-generate');await p.getByText(label).first().waitFor().catch(async e=>{throw Error('UI: '+await p.locator('#note').innerText()+'; request count '+idx+'; '+e.message)});
   assert.match(await p.locator('#exam').innerText(),/原題保留/);
  }
  assert.equal(idx,scenarios.length);assert.equal(reads,2);
  await p.click('#exam-generate');await p.getByText(/此工作區的草稿已生成/).first().waitFor();assert.match(await p.locator('#exam').innerText(),/新題套用/);
  await p.getByRole('link',{name:/學生自學/}).click();await p.getByRole('button',{name:'一鍵補齊語言輔助',exact:true}).click();
  await p.getByText(/已取消；未送出英譯請求/).first().waitFor();
  assert.match(batchPrompt,/最多送出 1 次 AI 請求/);assert.equal(translations,0);assert.deepEqual(fatal,[]);
  console.log('PASS: assessment error matrix, ambiguous legacy limits, retained draft, manual success, and cancelling translation without provider requests.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
