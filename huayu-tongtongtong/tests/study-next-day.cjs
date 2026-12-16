const {chromium}=require('playwright');
const assert=require('node:assert/strict'), fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'../launch.html'),'utf8');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}), p=await c.newPage();
 p.setDefaultTimeout(4800);let nextRefresh='ok', seen=[], error=[];
 p.on('pageerror',e=>error.push(String(e)));
 await c.route('**/*',async r=>{
  const q=r.request(), u=new URL(q.url());
  if(u.hostname==='local.test')return r.fulfill({body:html,contentType:'text/html; charset=UTF-8'});
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
  if(q.method()==='OPTIONS')return r.fulfill({headers,status:204});
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  const k=u.pathname.split('/').pop().replace('huayu_launch_','');seen.push(k);
  if(k==='token'){
    if(nextRefresh==='offline')return r.abort('internetdisconnected');
    if(nextRefresh==='rotate-once'){nextRefresh='ok';return r.fulfill({status:400,headers,json:{error_code:'refresh_token_already_used'}});}
    if(nextRefresh==='expired')return r.fulfill({status:400,headers,json:{error_code:'refresh_token_not_found'}});
    return r.fulfill({headers,json:{access_token:'synthetic-access-new',refresh_token:'synthetic-refresh-rotated',expires_in:3600}});
  }
  const data={
    'huayu-seat-access':{kind:'study',until_at:new Date(Date.now()+48*3600000).toISOString(),access_token:'synthetic-access',refresh_token:'synthetic-refresh',activity:'c'.repeat(64),expires_in:3600},
    open:{kind:'study',title:'週末計畫測試',dialogue:[{zh:'我們去車站。'}],items:[{prompt:'去哪裡？'},{prompt:'怎麼去？'}]},
    attempts:{ok:true,current:{id:'row',number:1,step:2}},item_review:{ok:true,work_id:'row',items:[]},study_media:{configured:true},attempt_progress:{ok:true,work_id:'row'},
  }[k];
  return data?r.fulfill({headers,json:data}):r.abort();
 });
 await p.goto('https://local.test/launch.html#seat='+'a'.repeat(64));await p.fill('#seat-input','7');await p.check('#seat-keep');await p.click('#seat-entry-form button');await p.waitForSelector('#begin');
 assert.equal(new URL(p.url()).hash,'#learn=1');
 await p.reload();if(process.argv.includes('--baseline')){await p.waitForSelector('#begin');await p.click('#begin')}await p.waitForSelector('h2:text("怎麼去")');
 if(!process.argv.includes('--baseline')){nextRefresh='rotate-once';const before=seen.filter(k=>k==='token').length;await p.reload();await p.waitForSelector('h2:text("怎麼去")');assert.equal(seen.filter(k=>k==='token').length,before+2);}
 nextRefresh='offline';await p.reload();await p.getByRole('heading',{level:1}).filter({hasNotText:'正在開啟學習活動'}).first().waitFor();const fail=await p.locator('h1').first().innerText();
 nextRefresh='ok';await p.reload();
 const resumed=await p.waitForSelector(process.argv.includes('--baseline')?'#begin':'h2:text("怎麼去")',{timeout:2200}).then(()=>true,()=>false);
 if(process.argv.includes('--baseline')){assert.match(fail,/需要新的個人連結/);assert.equal(resumed,false);console.log('REPRO seat clearing on transient failed refresh; healthy subsequent reload cannot recover in official HTML');return;}
 assert(resumed,'A transient failed refresh must not erase the session: '+fail);
 assert.deepEqual(error,[]);
 const stored=await p.evaluate(()=>JSON.stringify(localStorage));
 assert.match(stored,/huayu-study-bookmark/);assert.doesNotMatch(stored,/synthetic|a{64}|c{64}/);
 await p.evaluate(()=>sessionStorage.clear());
 await p.clock.setFixedTime(new Date(Date.now()+25*3600000));
 await p.goto('https://local.test/start#seat='+'a'.repeat(64));await p.fill('#seat-input','07');await p.click('#seat-entry-form button');
 await p.waitForSelector('h2:text("怎麼去")');
 assert.equal(seen.filter(k=>k==='huayu-seat-access').length,1);
 nextRefresh='expired';await p.reload();await p.getByRole('heading',{name:/需要新的個人連結/}).waitFor();
 assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(localStorage)),/huayu-study-bookmark/);
 console.log('PASS encrypted next-day resume, same-tab resume after initial claim and correct attempt; recovers after transient failed refresh, distinguishes expired old session');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
