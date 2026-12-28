const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const url='https://slide-review.test/',html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','launch.html'),'utf8');
const official=process.env.TBCL_INDEX?JSON.parse(fs.readFileSync(process.env.TBCL_INDEX,'utf8')):{};
const source='【對話】\n小青：週末去哪裡？\n小明：我想去公園。\n---\n【詞彙】\n詞語 | 拼音 | 釋義\n週末 | zhōumò | weekend\n公園 | gōngyuán | park';
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
try{
 const p=await b.newPage({viewport:{width:1100,height:820}}),errors=[],writes=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(5000);
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
 await p.route('**/*',async r=>{
  const req=r.request(),u=req.url();if(u===url)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,url))return;
  if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
  let json={ok:true};if(u.includes('tbcl-2026-index.json'))json=official;
  if(u.includes('/auth/v1/token'))json={access_token:'fixture'};
  if(u.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
  if(u.endsWith('_history'))json={classes:[],assignments:[],work:[]};
  if(u.endsWith('_snapshot_list'))json=[];
  if(/(_save|_prep_drafts|_classroom_question)$/.test(u))writes.push(u);
  return r.fulfill({json,headers});
 });
 await p.goto(url);await p.locator('#who').fill('teacher@example.test');await p.locator('#pass').fill('fixture');await p.locator('#form button').click();await p.waitForSelector('#prep-steps',{state:'attached'});
 const setup=await p.evaluate(({source})=>{
  const weird='殘飆魆驣驫';
  unit={...unit,title:'週末計畫｜隔離測試',source,tbcl:'3',level:'A2',sourceChecked:true,goals:['規劃週末'],goal:'規劃週末',minutes:100,method:'溝通型',slides:[
   {title:'這個週末，你想做什麼？',sourceLesson:true,lessonTiming:{phase:'lex',minutes:50},vocab:[{w:'週末',py:'zhōumò',tr:'weekend'}],questions:[{prompt:'週末去哪裡？',answer:'我想去公園。'}]},
   {title:'第二張'+weird,sourceLesson:true,lessonTiming:{phase:'form',minutes:50},studentTask:'看圖'+weird,questions:[{prompt:'你想去哪裡？'},{prompt:'你怎麼看'+weird+'？'}]}],study:[],exam:[]};
  syncHeader(true);sourceReview.checked=sourceReview.parts.map(()=>true);planOK=true;approveTBCL(true);renderItems();showStage('materials');drawDeck();
  return {key:prepUserKey,last:unit.slides[1].questions[1].prompt};
 },{source});assert.ok(setup.key);
 const audit=p.locator('details.book-audit').filter({hasText:'核對教材與提問用字'});
 await audit.locator('summary').click();await audit.getByRole('button',{name:'修改第 2 張第 2 題提問',exact:true}).click();
 const field=p.locator('[data-slide-question-index="1"] textarea').first();assert.ok(await field.evaluate(el=>document.activeElement===el));assert.match(await field.inputValue(),/殘飆/);
 await field.fill('你想去公園嗎？');
 await p.getByRole('button',{name:'儲存本頁草稿',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#slide-version')?.textContent.includes('本頁已存入此分頁草稿'));
 const saved=await p.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),setup.key);assert.equal(saved.unit.slides[1].questions[1].prompt,'你想去公園嗎？');assert.equal(saved.unit.slides[0].questions[0].prompt,'週末去哪裡？');
 assert.equal(await p.evaluate(()=>currentReleaseEditorState()),'draft');
 assert.equal(await p.locator('#open-class-question').isDisabled(),true);
 await p.locator('#approve-slide-deck').click();
 const approval=p.locator('#slide-approval-dialog[open]');await approval.waitFor();assert.match(await approval.innerText(),/核准目前簡報/);assert.equal(await p.locator('#classroom-question').evaluate(x=>x.open),false);
 assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);console.log('PASS: jump to exact second-slide question; page draft saves via session with snapshot unchanged elsewhere; QR distinguishes draft and approval without cloud writes.');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
