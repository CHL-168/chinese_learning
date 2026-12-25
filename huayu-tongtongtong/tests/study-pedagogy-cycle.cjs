const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const app='https://pedagogy-cycle.test/launch.html',html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8');
const {advanceTo}=require('./fixture-study-screens.cjs');
const img=(color,label)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="'+color+'"/><rect x="90" y="100" width="270" height="130" rx="18" fill="white"/><circle cx="150" cy="250" r="30" fill="#244a36"/><circle cx="310" cy="250" r="30" fill="#244a36"/><text x="380" y="180" font-size="40">'+label+'</text></svg>');
const pictures=[img('#dceee1','A'),img('#f2e6c7','B')],ids=['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'];
const lines=[{zh:'我今天搭公車去圖書館。'},{sp:'小美',zh:'你想搭公車還是走路？',playlistIds:[ids[0]]},{sp:'小明',zh:'我想搭公車。'},{zh:'首先，圖書館離車站很近，從車站出來後沿著大路往前走，不必換車，也不用走很遠。',playlistIds:[ids[0]],tr:'First, the library is near the bus station, so you can walk along the main road without changing buses.'},{zh:'其次，交通很方便，假日也有公車，大家可以先查時間，再一起在車站集合。',playlistIds:[ids[0]],tr:'Second, transport is convenient even on holidays, and everyone can meet at the station.'},{zh:'因此，我們可以搭公車去圖書館，這樣既能節省時間又能和同學一起出發。',playlistIds:[ids[0]],tr:'Therefore, we can save time and travel together by bus.'}];
const groups=[
 ['vocabulary','交通情境',['公車','圖書館'],'',[0],'你今天怎麼去圖書館？','我搭公車去圖書館。'],
 ['structure','還是／或者',[],'或者／還是',[1,2],'你想搭公車還是走路？','我想搭公車。'],
 ['dialogue','和朋友約時間',[],'',[1,2],'小明想怎麼去？','他想搭公車。'],
 ['text','說明交通安排',[],'',[3,4,5],'為什麼可以搭公車？','因為交通很方便。'],
 ['task','一起安排活動',[],'',[0,1,2],'你怎麼安排今天的活動？','我搭公車去圖書館。']
];
const plan=groups.map(([kind,title,words,pattern,lineIndices,prompt],i)=>({id:kind+'-1-a'+i,kind,title,words,pattern,lineIndices,examples:[],sourcePractice:[],slidePages:[i+1],minutes:4,practicePrompt:prompt}));
const items=groups.map(([kind,title,words,pattern,lineIndices,prompt,answer],i)=>({studyCoverageId:plan[i].id,prompt,example:answer,stimulus:'大家要一起去圖書館。',hint:'先說出交通方式。',material:{focus:'看情境，想一想怎麼說。',practice:'【情境問答】\n問：'+prompt+'\n答：'+answer+'\n問：你的朋友怎麼去？\n答：他想搭公車。',transfer:'【平行情境】\n情境：明天朋友要去公園。\n問：你們明天怎麼去公園？\n答：我們想走路去公園。'},media:{imageId:ids[0],parallelImageId:ids[1],cycleVoice:{m0q:{base:prompt,playlistIds:[ids[0]]}}}}));
const sample={kind:'study',title:'一起去圖書館',level:'A2',goals:['確認交通及安排'],reader:{lines,vocab:[{w:'公車',py:'gōngchē',tr:'bus'},{w:'圖書館',py:'túshūguǎn',tr:'library'}],grammar:['或者／還是'],learningPlan:plan},items};
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||undefined,args:['--no-sandbox']});try{
 for(const size of [{width:390,height:844},{width:820,height:1180},{width:1440,height:900}]){
 const p=await b.newPage({viewport:size});const errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;if(u.pathname.includes('/functions/'))external.push(u.pathname);return r.fulfill({json:{ok:true}})});
 await p.goto(app);
 const built=await p.evaluate(d=>{const m=buildHuayuJourney(d);return m.sections.map(s=>[s.id,...s.blocks.map(b=>[b.cycle?.main.length,b.cycle?.parallel.length,b.scene,b.parallelScene])]);},sample);
 assert.deepEqual(built,plan.map(g=>[g.kind,[2,1,true,true]]));
 const matching=await p.evaluate(({ids})=>{
  const main={phase:'呈現',imageId:ids[0],imageSceneKey:'同一個公車站',questions:[{prompt:'公車站在哪裡？',answer:'在學校旁邊。'},{prompt:'怎麼去學校？',answer:'搭公車去。'}]};
  const other={phase:'產出',imageId:ids[1],imageSceneKey:'同一個公車站',studentTask:'朋友要去公園。',questions:[{prompt:'你要怎麼去公園？',answer:'搭公車去。'}]};
  const group={kind:'vocabulary',words:['公車'],slides:[{slide:main},{slide:other}]};
  const duplicate=studySlideCycle(group),primary=studySlidePrimary(group);
  const distinct=studySlideCycle({...group,slides:[{slide:main},{slide:{...other,imageSceneKey:'另一天公園門口的交通情境'}}]});
  return {duplicate:!!duplicate,primary:!!primary,distinct:!!distinct,rawWorksheet:studyPedagogyCycleRequired({kind:'task',title:'原教材閱讀理解 1–4'})};
 },{ids});
 assert.deepEqual(matching,{duplicate:false,primary:true,distinct:true,rawWorksheet:false});
 await p.evaluate(({d,pics})=>{const host=document.createElement('div');host.id='test';document.body.replaceChildren(host);window.calls=[];window.voiceCalls=[];window.sourceCalls=[];mountHuayuJourney(host,buildHuayuJourney(d),{onScene:async(i,parallel)=>{calls.push([i,parallel]);return pics[parallel?1:0]},onCyclePlay:async(i,slot,text,player)=>{voiceCalls.push([i,slot,text]);player.hidden=false;},onPlay:async(rows)=>{sourceCalls.push(rows.map(l=>l.zh))},onState:()=>{}})},{d:sample,pics:pictures});
 const host=p.locator('#test');
 let count=0;
 for(const [i,g] of plan.entries()){
  await host.locator('[data-journey-module='+g.kind+']').click();
  const visible=host.locator('.j-screen:not([hidden])');
  if(g.kind==='dialogue'){
   assert.match(await visible.innerText(),/看圖，猜猜人物要說什麼/);const at=await visible.getAttribute('data-journey-screen-index');
   await host.locator('[data-journey-reference-open]').click();const original=host.locator('.j-material-dialog[open]');assert.equal(await original.locator('.j-reading li').count(),2);
   assert.deepEqual(await original.locator('.j-reading strong').allTextContents(),['小美','小明']);
   assert.equal(await original.locator('.j-reading li').first().locator('.guide-sentence-zh').evaluate(e=>{const c=e.cloneNode(true);c.querySelectorAll('[data-aid]').forEach(x=>x.remove());return c.textContent;}),lines[1].zh);
   await original.locator('[data-journey-play-line]').first().click();assert.deepEqual(await p.evaluate(()=>sourceCalls),[[lines[1].zh]]);
   await original.locator('[data-journey-reference-back]').click();assert.equal(await visible.getAttribute('data-journey-screen-index'),at);
  }
  if(['dialogue','text'].includes(g.kind))await advanceTo(host,host.locator('[data-cycle-step=model] img'));await visible.locator('[data-cycle-step=model] img').waitFor({state:'visible'});
  assert.equal(await visible.locator('img').getAttribute('src'),pictures[0]);
  assert.equal(await visible.locator('.j-cycle-question').textContent(),groups[i][5]);
  assert.equal(await visible.locator('.j-cycle-answer').isVisible(),true);await visible.getByRole('button',{name:'聽提問'}).click();assert.equal(await visible.locator('audio').isVisible(),true);
  const guided=host.locator('[data-cycle-step=guided]');
  await advanceTo(host,guided.locator('img'));assert.equal(await host.locator('[data-cycle-step=model] audio').evaluate(a=>a._cycleRun),2,'leaving the model cancels pending audio');
  assert.equal(await visible.locator('.j-cycle-answer').isVisible(),false);
  await visible.getByRole('textbox',{name:'這一題的回答'}).fill('我的作答');
  assert.equal(await visible.getByRole('button',{name:'聽示範'}).isVisible(),false);await visible.getByRole('button',{name:'看參考說法'}).click();assert.equal(await visible.locator('.j-cycle-answer').isVisible(),true);await visible.getByRole('button',{name:'聽示範'}).click();
  await visible.getByRole('button',{name:'返回自己的回答'}).click();assert.equal(await visible.locator('audio').isVisible(),false);assert.equal(await visible.locator('audio').evaluate(a=>a._cycleRun),2);assert.equal(await visible.getByRole('textbox',{name:'這一題的回答'}).inputValue(),'我的作答');
  await host.locator('[data-journey-screen-next]').click();assert.equal(await visible.locator('.j-cycle-question').textContent(),'你的朋友怎麼去？');assert.equal(await visible.locator('img').getAttribute('src'),pictures[0]);
  const parallel=host.locator('[data-cycle-step=parallel]');await advanceTo(host,parallel.locator('img'));
  assert.equal(await visible.locator('img').getAttribute('src'),pictures[1]);assert.equal(await visible.locator('.j-cycle-answer').isVisible(),false);
  for(const step of ['model','guided','parallel']){assert.equal(await host.locator('[data-cycle-step='+step+']').count(),step==='guided'?2:1);}
  // Rewind to measure every screen including original material and both scenes.
  await host.locator('[data-journey-phase=learn]').click();
  while(true){const over=await p.evaluate(()=>{const m=document.querySelector('.j-step-main'),f=document.querySelector('.j-step-footer').getBoundingClientRect();return{over:m.scrollHeight-m.clientHeight,foot:f.bottom,viewport:innerHeight,title:document.querySelector('.j-phase').textContent}});if(over.over>2)console.log('OVER DETAIL',await p.evaluate(()=>[...(document.querySelector('.j-screen:not([hidden]) .j-cycle-card')||document.querySelector('.j-screen:not([hidden])')).children].map(x=>[x.tagName,x.className,x.getBoundingClientRect().height,getComputedStyle(x).marginBlockStart,getComputedStyle(x).marginBlockEnd])));assert(over.over<=2&&over.foot<=over.viewport+1,JSON.stringify(over));count++;
  const next=host.locator('[data-journey-screen-next]');if(await next.getAttribute('data-journey-boundary')==='home')break;await next.click();}
  await host.locator('.j-step-dialog [data-journey-home]').click();
 }
 assert.deepEqual((await p.evaluate(()=>calls)).sort(),plan.flatMap((_,i)=>[[i,false],[i,true]]).sort());
 assert.equal((await p.evaluate(()=>voiceCalls)).length,10);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS five modules, '+size.width+'px, '+count+' screens; two scene images, Q&A reveal and answer retained, no learner AI');
 if(process.env.HUAYU_B1_REAL_FIXTURE&&size.width===1440){
  const d=JSON.parse(fs.readFileSync(process.env.HUAYU_B1_REAL_FIXTURE,'utf8')).unit;
  const coverage=await p.evaluate(u=>{const reader=studyAlignedReader(u),plan=studyAlignedPlan(u,reader);return {n:plan.length,groups:Object.fromEntries([...new Set(plan.map(g=>g.kind))].map(k=>[k,plan.filter(g=>g.kind===k).length])),primaryCandidates:plan.filter(g=>studySlidePrimary(g)?.scene?.imageId).length,cycleRequired:plan.filter(studyPedagogyCycleRequired).length,reuse:plan.filter(g=>studySlideCycle(g)?.scene?.imageId).length,reuseParallel:plan.filter(g=>studySlideCycle(g)?.parallelScene?.imageId&&studySlideCycle(g).scene.imageId!==studySlideCycle(g).parallelScene.imageId).length,existing: u.study.filter(x=>x.imageId).length,source:reader.lines.length,words:reader.vocab.length,grammar:reader.grammar.length};},d);
  console.log('ACTUAL B1 SOURCE COVERAGE',JSON.stringify(coverage));assert.equal(coverage.n,32);assert.equal(coverage.source,12);assert.equal(coverage.words,31);assert.equal(coverage.grammar,8);assert.equal(coverage.groups.dialogue,undefined);
 }
 await p.close();
 }
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
