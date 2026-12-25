const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const base=path.join(__dirname,'..');
// Fixture-only hook to exercise the retained legacy closure, never added to
// production. The real 20-item button remains untouched and is checked below.
const sourceHtml=fs.readFileSync(path.join(base,'launch.html'),'utf8');
const hookAnchor="on('exam-generate',()=>{";
assert.equal(sourceHtml.split(hookAnchor).length,2);
const html=Buffer.from(sourceHtml.replace(hookAnchor,hookAnchor+"if(window.__fixtureLegacyShort===true)return generateOne('exam');"));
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
  p.setDefaultTimeout(9000);let idx=0,reads=0,translations=0,translationFields=[],fatal=[];
  p.on('pageerror',e=>fatal.push(e.message));
  p.on('dialog',d=>d.accept());
  await c.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url());
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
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
   if(n==='huayu-teaching-draft'){
     translations++;const body=q.postDataJSON();assert.equal(body.action,'slide_language_review');
     translationFields.push(...body.fields);assert(body.fields.every(x=>!x.needPy&&x.needTr));
     d={fields:body.fields.map(x=>({...x,tr:'Synthetic English translation.'}))};
    }
   if(n==='huayu-launch'){
    const row=scenarios[idx++];
    if(row){const [status,data]=row;return status?r.fulfill({status,headers:cors,json:data}):r.abort();}
    const reading={type:'reading',prompt:'新題套用：如果下雨，他們去哪裡？',stimulus:source,options:['圖書館','郵局'],answer:0,reason:'「我們去圖書館吧。」',evidence:['我們去圖書館吧']};
    const listening={type:'listening',prompt:'他們打算幾點見面？',stimulus:source,options:['早上九點','晚上九點'],answer:0,reason:'「早上九點在車站見面」',evidence:['早上九點在車站見面']};
    const speaking={type:'speaking',prompt:'請說說你週末想去哪裡，幾點見面？',stimulus:'週末計畫',reason:'我想去公園，早上九點見面。',options:[],answer:null};
    // The new completeness gate refuses a partial replacement of an old draft.
    d={draft:{exam:idx===scenarios.length+1?[reading]:[reading,listening,speaking]}};
   }
   return r.fulfill({headers:cors,json:d});
  });
  await p.goto(app+'/#courses');
  await p.locator('#who').fill('fixture@example.test');await p.locator('#pass').fill('fixture-only');await p.locator('#form button').click();
  await p.getByRole('button',{name:'開啟課程',exact:true}).click();
  await p.getByRole('link',{name:/學習評量/}).click();
  await p.evaluate(()=>{window.__fixtureLegacyShort=true});
  // Legacy generation error coverage; the public button now opens the staged 20-item flow.
  for(const [,,label] of scenarios){
   await p.click('#exam-generate');await p.getByText(label).first().waitFor().catch(async e=>{throw Error('UI: '+await p.locator('#note').innerText()+'; request count '+idx+'; '+e.message)});
   assert.match(await p.locator('#exam').innerText(),/原題保留/);
  }
  assert.equal(idx,scenarios.length);assert.equal(reads,2);
  await p.click('#exam-generate');await p.getByText(/本次未套用，已保留原草稿/).first().waitFor();
  assert.match(await p.locator('#exam').innerText(),/原題保留/);
  assert.match(await p.locator('#exam-recovery').innerText(),/缺少題型：聽力、口語/);
  await p.click('#exam-generate');await p.getByText(/評量草稿已生成。請逐題核對/).first().waitFor();
  assert.equal(await p.evaluate(()=>unit.exam.length),3);
  assert.equal(await p.evaluate(()=>unit.exam[0].prompt),'新題套用：如果下雨，他們去哪裡？');
  await p.evaluate(()=>{window.__fixtureLegacyShort=false});
  const oldDraft=await p.evaluate(()=>JSON.stringify(unit.exam));
  const requestCount=idx;
  await p.click('#exam-generate');
  assert.equal(await p.getByLabel('卷型',{exact:true}).inputValue(),'half');
  assert.equal(await p.evaluate(()=>JSON.stringify(paperWork(unit).get('lesson').items)),oldDraft);
  assert.equal(idx,requestCount,'Public button must not generate a legacy short assessment');
  await p.getByRole('link',{name:/學生自學/}).click();
  // Translation is a deliberate one-click operation, not automatic on entry;
  // the earlier confirmation popup was replaced with visible batch progress.
  assert.equal(translations,0);
  await p.getByRole('button',{name:'補齊拼音與英譯（含 AI）',exact:true}).click();
  await p.getByText(/已補齊/).first().waitFor();
  assert.equal(translations,1);assert(translationFields.length>0);
  assert.equal(new Set(translationFields.map(x=>x.text)).size,translationFields.length);
  assert.deepEqual(fatal,[]);
  console.log('PASS: assessment error matrix, ambiguous limits, incomplete draft preservation, verified complete success, and explicit one-click translation only.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
