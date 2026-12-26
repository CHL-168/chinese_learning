const {serveSiteAssets}=require('./fixture-site-assets.cjs');
const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const url='https://study-assist.test/', html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8');
const vendor=fs.readFileSync(process.env.PINYIN_VENDOR||require('node:path').join(__dirname,'..','vendor/pinyin-pro-3.29.5.js'),'utf8');
const vm=require('node:vm'),edge=fs.readFileSync(process.env.TEACHING_EDGE||require('node:path').join(__dirname,'..','supabase/functions/huayu-teaching-draft/index.ts'),'utf8').replace(/^export\s+/gm,'');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
try{
 const page=await b.newPage({viewport:{width:380,height:760}}),errors=[],dialogs=[],batches=[];
 page.setDefaultTimeout(7000);page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>{dialogs.push(d.message());d.dismiss();});
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
 const vendorPath='/vendor/pinyin-pro-3.29.5.js';let failing=true;
 await page.route('**/*',async r=>{
  const req=r.request(),u=req.url();if(u===url)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});if(u.endsWith(vendorPath))return r.fulfill({body:vendor,contentType:'text/javascript'});
  if(await serveSiteAssets(r,url))return;
  if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
  let json={ok:true};
  if(u.includes('/auth/v1/token'))json={access_token:'fixture'};
  if(u.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
  if(u.endsWith('_history'))json={classes:[],assignments:[],work:[]};
  if(u.endsWith('_snapshot_list'))json=[];
  if(u.endsWith('/huayu-teaching-draft')){
   const input=req.postDataJSON();
   const validated=vm.runInNewContext(edge+'\n;readInput(input)',{input,Deno:{serve:()=>{}}});
   batches.push(input.fields.map(x=>x.text));assert.equal(validated.action,'slide_language_review');assert.ok(input.fields.every(f=>!f.needPy&&f.needTr));assert.deepEqual(input.goals,[]);
   if(batches.length===2&&failing){failing=false;return r.fulfill({status:429,headers,json:{code:'teacher_limit',error:'teacher_limit'}});}
   json={fields:input.fields.map((f,i)=>({...f,tr:'This is a weekend plan '+i+'.'}))};
  }
  return r.fulfill({json,headers});
 });
 await page.goto(url);await page.locator('#who').fill('teacher@example.test');await page.locator('#pass').fill('fixture');await page.locator('#form button').click();await page.waitForSelector('#prep-steps',{state:'attached'});
 await page.evaluate(()=>{
  const study=Array.from({length:12},(_,i)=>({prompt:'你週末想做什麼（'+(i+1)+'）？',stimulus:'我想和朋友去公園（'+(i+1)+'）。',example:i===11?'我想和朋友去公園（1）。':'要是下雨，我們就去圖書館（'+(i+1)+'）。',options:[]}));
  study[0].guide={base:study[0].prompt,py:'nǐ zhōu mò xiǎng zuò shén me',tr:'What would you like to do this weekend?'};
  unit={...unit,title:'週末計畫｜隔離測試',source:'【對話】\n小青：週末去哪裡？\n小明：我想去公園。',tbcl:'3',level:'A2',goals:['安排週末活動'],goal:'安排週末活動',minutes:100,method:'溝通型',slides:[],study,exam:[]};
  syncHeader(true);renderItems();showStage('study');
 });
 const region=page.getByRole('region',{name:'批次補齊自學語言輔助'}),status=region.getByRole('status'), button=region.locator('button');
 assert.equal(batches.length,0);await button.click();
 await region.getByRole('progressbar',{name:'英譯批次進度'}).waitFor();assert.equal(await button.isDisabled(),true);
 await status.getByText(/教師帳號的 24 小時用量已達上限/).waitFor();
 assert.equal(batches.length,2);assert.equal(batches[0].length,12);assert.equal(batches[1].length,12);
 const snapshot=()=>page.evaluate(()=>unit.study.map(x=>[studyAssistValue(x,'prompt'),studyAssistValue(x,'stimulus'),studyAssistValue(x,'example')]));
 const before=await snapshot();assert.equal(before[0][0].tr,'What would you like to do this weekend?');assert.ok(before[11][0].py);assert.ok(before.flat().filter(f=>f.tr).length>=13);
 await button.click();await status.getByText(/已補齊/).waitFor();assert.equal(batches.length,4);
 assert.deepEqual(batches[2],batches[1]);assert.ok(!batches[2].some(x=>batches[0].includes(x)));
 const after=await snapshot();assert.equal(after.flat().filter(f=>f.tr).length,36);assert.equal(after[0][0].tr,before[0][0].tr);
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem(prepUserKey)).unit.study[11].guide.example.tr!==''),true);
 await button.click();await status.getByText(/沒有尚待補齊/).waitFor();assert.equal(batches.length,4);
 assert.deepEqual(dialogs,[]);assert.deepEqual(errors,[]);console.log('PASS: mobile teacher control, no popup, 36 fields with deduplication; local pinyin, quota interruption, retained drafts, retry and no extra request.');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
