const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const site='https://classic-teacher.test/launch.html',html=fs.readFileSync(path.join(__dirname,'../launch.html'),'utf8');
const opts=['甲','乙','丙','丁','戊','己'],source='小王和朋友安排週末，一起討論時間和交通，最後決定搭車去公園。';
async function run(band){const unique=band==='A',count=unique?5:4;const exam=Array.from({length:20},(_,j)=>{
 const type=j<9?'reading':j<18?'listening':'speaking';
 return {itemId:'synthetic-'+j,type,tocflType:j<count?(unique?'a-read-complete':'b-read-cloze'):(unique?{reading:'a-read-comprehension',listening:'a-list-dialogue-text',speaking:'a-speak-answer'}:{reading:'b-read-comprehension',listening:'b-list-dialogue',speaking:'b-speak-experience'})[type],prompt:'合成題幹 '+(j+1),source:'unit-fixture',stimulus:j<count?'共同篇章：'+source+Array.from({length:count},(_,i)=>'〔'+(i+1)+'〕').join(''):source,reason:'教師解析不得顯示',options:type==='speaking'?[]:j<count?(unique?opts:opts.slice(0,4).map(z=>z+j)):['甲','乙','丙','丁'],answer:type==='speaking'?null:j<count?(unique?j:1):0,...(j<count?{group:'fixed-group'}:{})};
});
const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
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
 await p.evaluate(({exam,source,unique})=>{unit={...unit,title:'合成教材試答',source,sourceChecked:true,level:unique?'A2':'B1',tbcl:unique?'3':'4',goals:['安排週末行程'],goal:'安排週末行程',examPaper:'half',exam};syncHeader(true);showStage('exam');renderItems();},{exam,source,unique});
 await p.getByRole('button',{name:'整卷試答（學生視角）',exact:true}).click();
 const trial=p.locator('dialog[open]').last();await trial.locator('#q20-start').click();
 await trial.locator('.exam-group-choices').waitFor();
 assert.equal(await trial.locator('.exam-group-passage').textContent(),exam[0].stimulus);
 assert.equal(await trial.locator('fieldset.exam-group-question').count(),count);
 assert.equal(await trial.locator('.exam-group-options label.option').count(),count*(unique?6:4));
 assert.equal(await trial.locator('.exam-group-choices table').count(),0);
 assert.equal((await trial.textContent()).includes('教師解析不得顯示'),false);
 for(const [i,group] of (await trial.locator('.exam-group-question').all()).entries())assert.deepEqual(await group.locator('.exam-group-option-text').allTextContents(),exam[i].options);
 for(let i=0;i<count;i++)await trial.locator('[name=q20-matrix-'+i+'][value="'+i+'"]').check();
 await trial.locator('#q20-matrix-next').click();await trial.getByRole('heading',{name:'合成題幹 '+(count+1),exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS teacher Band '+band+': conventional choice cards preserving distinct per-question options and no teacher answer leakage');
}finally{await browser.close()}}
(async()=>{await run('A');await run('B')})().catch(e=>{console.error(e);process.exitCode=1});
