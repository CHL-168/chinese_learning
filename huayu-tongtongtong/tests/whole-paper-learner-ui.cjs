const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const site='https://whole-paper-fixture.test/launch.html',html=fs.readFileSync(__dirname+'/../launch.html','utf8');
const invite='a'.repeat(64),work='10000000-0000-4000-8000-000000000001',uid='10000000-0000-4000-8000-000000000002';
const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
async function run(band,viewport){const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000);
 let cursor=0,done=false,groupCalls=0,singleCalls=0;
 const unique=band==='A',count=unique?5:4,opts=['甲','乙','丙','丁','戊','己'].slice(0,unique?6:4),items=Array.from({length:20},(_,i)=>({type:'reading',prompt:'閱讀題 '+(i+1),stimulus:'教材情境',options:i<count?(unique?opts:opts.map(z=>z+'（'+i+'）')):['甲','乙']}));
 const picks=unique?[5,1,2,3,4]:[1,1,1,1];
 const state=()=>({ok:true,work_id:work,next_index:cursor,total:20,ready:cursor===20,done,score:20,notes:done?items.map((x,i)=>({type:x.type,selected:x.options[i<count?picks[i]:1],selectedIndex:i<count?picks[i]:1,correct:x.options[i<count?picks[i]:1],correctIndex:i<count?picks[i]:1,review:{prompt:x.prompt,stimulus:i<count?'共同文章':x.stimulus,options:x.options,reason:'解析：共同教材支持答案'}})):[]});
 await page.route('**/*',async r=>{
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,site))return;
  const u=new URL(r.request().url());if(u.origin===new URL(site).origin&&u.pathname==='/launch.html')return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  const a=r.request().postDataJSON()||{},op=u.pathname.split('/').pop();let json={ok:true};
  if(op==='token')json={access_token:'fixture',user:{id:uid}};
  if(op.endsWith('_open'))json={kind:'exam',examPaper:'half',title:'整卷模擬驗收',items:items.map(x=>({type:x.type}))};
  if(op.endsWith('_attempts'))json={ok:true,current:{id:work,number:1,done},attempts:[],...state()};
  if(op.endsWith('_item_review'))json={ok:true,work_id:work,items:[]};
  if(op.endsWith('_exam_play')){if(a.p_action==='review'){assert.equal(done,true);json={ok:true,items};}else{assert.equal(a.p_index,cursor);json={ok:true,used:0,limit:0,startedAt:new Date().toISOString(),question:items[cursor]};}}
  if(op.endsWith('_exam_group')){
   assert.equal(a.p_index,cursor);
   if(a.p_action==='preview')json=cursor===0?{available:true,first:0,last:count-1,rows:items.slice(0,count).map((x,n)=>({n,prompt:x.prompt,...(unique?{}:{options:x.options})})),stimulus:'共同文章',options:items[0].options,unique}:{available:false};
   else{assert.deepEqual(a.p_choices,picks);groupCalls++;cursor=count;json=state();}
  }
  if(op.endsWith('_exam_forward')){
   if(a.p_action==='commit'){assert.equal(a.p_index,cursor);assert.equal(a.p_choice,1);assert.ok(cursor>=count);cursor++;singleCalls++;}
   if(a.p_action==='submit'){assert.equal(cursor,20);done=true;}
   json=state();
  }
  if(op.endsWith('_activity_media_asset'))json={ok:true,media:{},assets:[]};
  return r.fulfill({headers,json});
 });
 await page.goto(site+'#a='+invite);await page.locator('#who').fill('h000000000000001');await page.locator('#pass').fill('fixture-pass');await page.getByRole('button',{name:'登入',exact:true}).click();await page.locator('#begin').click();
 await page.locator('.exam-group-choices').waitFor();assert.equal(await page.locator('.exam-group-question').count(),count);assert.equal(await page.locator('.exam-group-question .option').count(),count*opts.length);assert.equal(await page.locator('.exam-group-choices table').count(),0);
 assert.equal(await page.locator('#back').count(),0);assert.equal(await page.getByText('共同文章',{exact:true}).count(),1);
 const locales=['zh-Hant','en','vi','id','ja'],buttons=['確認整組，繼續','Confirm group and continue','Xác nhận nhóm và tiếp tục','Konfirmasi kelompok dan lanjut','問題グループを確定して次へ'];
 for(let i=0;i<locales.length;i++){await page.locator('#aom-interface-language').selectOption(locales[i]);assert.equal(await page.locator('#learner-matrix-next').textContent(),buttons[i]);assert.equal(await page.locator('.exam-group-passage').textContent(),'共同文章');assert.equal(await page.locator('.exam-group-question').count(),count);assert.equal(await page.getByText('閱讀題 1',{exact:true}).count(),1);for(const [j,f] of (await page.locator('.exam-group-question').all()).entries()){assert.deepEqual(await f.locator('.exam-group-option-text').allTextContents(),items[j].options);assert.deepEqual(await f.locator('.exam-group-letter').allTextContents(),opts.map((x,k)=>String.fromCharCode(65+k)+'．'));}}
 await page.locator('#aom-interface-language').selectOption('zh-Hant');
 const layout=await page.locator('.exam-group-question').first().evaluate(f=>{const a=[...f.querySelectorAll('.option')].map(x=>x.getBoundingClientRect());return {vertical:a.every((r,i)=>i===0||r.top>=a[i-1].bottom-1),fits:document.documentElement.scrollWidth<=innerWidth,height:a.every(x=>x.height>=44)};});
 assert.deepEqual(layout,{vertical:true,fits:true,height:true});
 const frame=await page.evaluate(()=>({scroll:document.documentElement.scrollHeight-innerHeight,footer:document.querySelector('#assessment-controls').getBoundingClientRect().bottom-innerHeight}));assert(frame.scroll<=1&&frame.footer<=1,JSON.stringify(frame));
 if(unique){for(let j=0;j<count;j++)await page.locator('[name=learner-matrix-'+j+'][value="5"]').check();await page.locator('#learner-matrix-next').click();await page.getByText(/每個選項只限使用一次。/).first().waitFor();assert.equal(groupCalls,0);}
 for(let j=0;j<count;j++)await page.locator('[name=learner-matrix-'+j+'][value="'+picks[j]+'"]').check();await page.locator('#learner-matrix-next').click();
 for(let i=count;i<20;i++){await page.getByRole('heading',{name:items[i].prompt,exact:true}).waitFor();await page.locator('[name=choice][value="1"]').check();await page.locator('#go').click();}
 await page.locator('#exam-submit').click();await page.getByRole('heading',{name:'結束考試，請查看評量結果',exact:true}).waitFor();await page.locator('#exam-view-result').click();await page.getByRole('heading',{name:'已交卷',exact:true}).waitFor();
 assert.equal(await page.locator('.exam-answer-receipt li').count(),20);assert.match(await page.locator('.exam-answer-receipt').textContent(),/我的答案：.*正確答案：/);assert.equal(await page.locator('.exam-answer-reason').count(),20);assert.equal(await page.locator('.exam-receipt-question h3').count(),20);assert.equal(await page.locator('.exam-receipt-stem').first().innerText(),'共同文章');assert.equal(groupCalls,1);assert.equal(singleCalls,20-count);assert.equal(done,true);assert.deepEqual(errors,[]);
 console.log('PASS student Band '+band+' '+viewport.width+'px: independent per-question vertical choices, atomic submission, elapsed display, five languages and forward-only final submission (mock requests).');
 }finally{await browser.close()}}
(async()=>{for(const viewport of [{width:390,height:844},{width:820,height:1180},{width:1440,height:900}]){await run('A',viewport);await run('B',viewport)}})().catch(e=>{console.error(e);process.exitCode=1});
