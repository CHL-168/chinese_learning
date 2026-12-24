const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const site='https://classic-teacher.test/launch.html',html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8');
const opts=['甲','乙','丙','丁','戊','己'],source='小王和朋友安排週末，一起討論時間和交通，最後決定搭車去公園。';
const exam=Array.from({length:20},(_,j)=>{
 const type=j<9?'reading':j<18?'listening':'speaking';
 return {itemId:'synthetic-'+j,type,tocflType:j<5?'a-read-complete':({reading:'a-read-comprehension',listening:'a-list-dialogue-text',speaking:'a-speak-answer'})[type],prompt:'合成題幹 '+(j+1),source:'unit-fixture',stimulus:j<5?'共同篇章：'+source+'〔1〕〔2〕〔3〕〔4〕〔5〕':source,reason:'教師解析不得顯示',options:type==='speaking'?[]:j<5?opts:['甲','乙','丙','丁'],answer:type==='speaking'?null:j<5?j:0,...(j<5?{group:'fixed-group'}:{})};
});
const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
 await p.route('**/*',async route=>{
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(route,site))return;
  const q=route.request(),u=new URL(q.url());
  if(u.href===site)return route.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(!u.hostname.endsWith('.supabase.co'))return route.abort();
  if(q.method()==='OPTIONS')return route.fulfill({status:204,headers});
  const op=u.pathname.split('/').pop();let json={ok:true,items:[],links:[]};
  if(op==='token')json={access_token:'fixture-teacher',user:{id:'10000000-0000-4000-8000-000000000001'}};
  if(op.endsWith('_dashboard'))json={allowed:true,units:[],links:[],work:[],learners:[]};
  if(op.endsWith('_history'))json={classes:[],assignments:[],work:[]};
  if(op.endsWith('_snapshot_list'))json=[];
  return route.fulfill({headers,json});
 });
 await p.goto(site);await p.locator('#who').fill('teacher@fixture.test');await p.locator('#pass').fill('fixture');await p.getByRole('button',{name:'登入',exact:true}).click();await p.locator('#exam-edits').waitFor({state:'attached'});
 await p.evaluate(({exam,source})=>{unit={...unit,title:'合成教材試答',source,sourceChecked:true,level:'A2',tbcl:'3',goals:['安排週末行程'],goal:'安排週末行程',examPaper:'half',exam};syncHeader(true);showStage('exam');renderItems();},{exam,source});
 await p.getByRole('button',{name:'整卷試答（學生視角）',exact:true}).click();
 const trial=p.locator('dialog[open]').last();await trial.locator('#q20-start').click();
 await trial.locator('.exam-group-choices').waitFor();
 assert.equal(await trial.locator('.exam-group-passage').textContent(),'共同篇章：'+source+'〔1〕〔2〕〔3〕〔4〕〔5〕');
 assert.equal(await trial.locator('fieldset.exam-group-question').count(),5);
 assert.equal(await trial.locator('.exam-group-options label.option').count(),30);
 assert.equal(await trial.locator('.exam-group-choices table').count(),0);
 assert.equal((await trial.textContent()).includes('教師解析不得顯示'),false);
 for(const group of await trial.locator('.exam-group-question').all())assert.deepEqual(await group.locator('.exam-group-option-text').allTextContents(),opts);
 for(let i=0;i<5;i++)await trial.locator('[name=q20-matrix-'+i+'][value="'+i+'"]').check();
 await trial.locator('#q20-matrix-next').click();await trial.getByRole('heading',{name:'合成題幹 6',exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS teacher trial: original common passage with five conventional stacked question cards, atomic group confirmation, no answer leakage');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
