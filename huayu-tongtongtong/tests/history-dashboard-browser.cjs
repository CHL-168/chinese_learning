const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const site='https://history-dashboard.test/launch.html',html=fs.readFileSync(__dirname+'/../launch.html','utf8');
const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1200,height:850}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
 const roster=Array.from({length:6},(_,i)=>({seat:String(i+1),learner_id:'student'+i,progress:i<4?'done':i===4?'ongoing':'not_started',pending:i===2}));
 await page.route('**/*',async r=>{
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,site))return;
  const u=new URL(r.request().url());if(u.origin===new URL(site).origin&&u.pathname==='/launch.html')return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  const op=u.pathname.split('/').pop();return r.fulfill({headers,json:op.endsWith('class_roster_history')?{ok:true,rows:roster}:{ok:true,work:[]}});
 });
 await page.goto(site);
 await page.evaluate((roster)=>{jwt='fixture';const root=document.createElement('div');root.id='history-fixture';document.querySelector('#app').replaceChildren(root);
  const learners=roster.map(r=>({id:r.learner_id,label:r.seat,class_id:'class'}));const work=learners.slice(0,5).map((r,i)=>({id:'w'+i,learner_id:r.id,label:r.label,class_id:'class',unit_id:'unit',link_id:'release',done:i<4,attempt_no:1,kind:'exam',title:'實際試題',has_voice:i===2,has_feedback:false}));
  learningHistory(root,{classes:[{id:'class',label:'測試班級'}],learners,links:[{id:'release',unit_id:'unit',class_id:'class',kind:'exam',title:'實際試題'}],units:[],work},{title:x=>x,okAudio:()=>true,examMetrics:async()=>({ok:true,submitted_participants:5,submitted_attempts:5,items:[{index:0,type:'reading',prompt:'閱讀有足夠有效作答',participants:5,attempted:5,correct:4},{index:1,type:'reading',prompt:'閱讀少於門檻',participants:4,attempted:4,correct:4},{index:2,type:'listening',prompt:'聽力紀錄不足',participants:3,attempted:3,correct:1},{index:3,type:'speaking',prompt:'口語錄音',participants:2,attempted:2,oral_pending:1,oral_published:1}]})});
 },roster);
 const root=page.locator('#history-fixture');await root.getByLabel('班級',{exact:true}).selectOption('class');await root.getByLabel('點名總覽發放活動').selectOption('release');
 await root.locator('.history-roster-chart').getByText('已完成 4／6 位（67%）').waitFor();await root.locator('[data-part=not_started]').click();assert.equal(await root.locator('.learner-attempt-list li').count(),1);assert.match(await root.locator('.learner-attempt-list li').innerText(),/座號 6/);
 await root.getByLabel('單元',{exact:true}).selectOption('unit');const reading=root.locator('[data-history-skill=reading]'),listening=root.locator('[data-history-skill=listening]'),speaking=root.locator('[data-history-skill=speaking]');await reading.getByText('80%').waitFor();await reading.getByText(/1／2 題可統計/).waitFor();await listening.getByText('—',{exact:true}).waitFor();await speaking.getByText('1／2 次',{exact:true}).waitFor();
 await reading.click();assert.equal(await root.locator('.history-question-results > details').count(),2);await speaking.click();assert.equal(await root.locator('.history-question-results > details').count(),1);assert.match(await root.locator('.history-question-results > details').innerText(),/口語錄音/);
 for(const width of [1200,768,390]){await page.setViewportSize({width,height:850});assert.equal(await root.evaluate(x=>x.scrollWidth<=x.clientWidth),true,'no horizontal overflow '+width);}
 assert.deepEqual(errors,[]);console.log('PASS: verified roster denominator, segment drilldown, actual objective rates and privacy exclusion, oral pending, capability filtering, responsive dashboard.');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
