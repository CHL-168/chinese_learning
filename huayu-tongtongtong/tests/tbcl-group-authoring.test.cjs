const {chromium}=require('playwright'), a=require('node:assert/strict');
(async()=>{
const html=require('node:fs').readFileSync(process.env.HUAYU_TEST_HTML||require('node:path').join(__dirname,'../launch.html'),'utf8');
const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
try {
 const p=await b.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.request().url()==='http://fixture.invalid/'?r.fulfill({body:html,contentType:'text/html'}):r.abort());
 await p.goto('http://fixture.invalid/',{waitUntil:'domcontentloaded'});
 await p.evaluate(()=>{
  jwt='synthetic-token';teacher({units:[],works:[],students:[],classes:[],attempts:[],allowed:true},'synthetic-teacher');
  $('source').value='我平常跟朋友去公園。我週末常常跟家人運動。';adjustGoals(['能自我介紹並說平常的休閒習慣']);reviewSourceSections();sourceReview.checked=sourceReview.parts.map(()=>true);$('approval').checked=true;planOK=true;takeHeader();syncTBCL();prepShow(2,false);
 });
 await p.locator('#tbcl-theme-summary').click();
 await p.locator('#tbcl-theme').getByLabel('個人資料',{exact:true}).check();
 await p.locator('#tbcl-theme').getByLabel('休閒、娛樂',{exact:true}).check();
 a.deepEqual(await p.evaluate(()=>unit.tbclThemes),['個人資料','休閒、娛樂']);
 await p.evaluate(()=>{tbclReview={key:tbclKey(),approved:false,items:[{kind:'w',id:71,name:'打球',level:'2',official:'打球',goal:1,situation:'在公園介紹興趣',sourceAnchor:'朋友',jointUse:'跟朋友打球',why:'說明休閒習慣',example:'我平常跟朋友打球。',assessment:'說平常的活動',use:false}]};syncTBCL()});
 const g=p.locator('#tbcl-at-task details').first();await g.locator('summary').click();await g.getByRole('button',{name:'採用這組補充'}).click();
 a.equal(await p.evaluate(()=>unit.tbclExtras[0].name),'打球');
 await p.locator('#tbcl-teacher-add summary').click();
 await p.getByLabel('詞彙或句型',{exact:true}).fill('滑直排輪');
 await p.getByLabel('使用情境（選填）',{exact:true}).fill('介紹週末活動');
 await p.getByLabel('例句',{exact:true}).fill('我週末常跟朋友滑直排輪。');
 await p.getByLabel('為什麼有幫助？（可填搭配詞或任務）',{exact:true}).fill('跟朋友一起活動');
 await p.getByRole('button',{name:'加入整個單元'}).click();
 a.equal(await p.locator('#tbcl-recs').getByText('教師自補（未標 TBCL 級別）').count(),1);
 a.match(await p.evaluate(()=>tbclDraftSource(unit.source,unit.tbclExtras)),/滑直排輪（教師自補，未標 TBCL 級別/);
 await p.evaluate(()=>storePrepDraft());await p.reload({waitUntil:'domcontentloaded'});
 await p.evaluate(()=>{jwt='synthetic-token';teacher({units:[],works:[],students:[],classes:[],attempts:[],allowed:true},'synthetic-teacher')});
 a.deepEqual(await p.evaluate(()=>unit.tbclThemes),['個人資料','休閒、娛樂']);
 a.equal(await p.evaluate(()=>unit.tbclExtras.some(x=>x.name==='滑直排輪'&&x.author==='teacher')),true);
 await p.locator('#tbcl-recs').getByRole('button',{name:'從本課移除'}).click();
 a.deepEqual(await p.evaluate(()=>unit.tbclExtras.map(x=>x.name)),['打球']);a.deepEqual(errors,[]);
 console.log('PASS Chromium actual teacher entry: themes, task group adoption, source roles, reload, remove');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
