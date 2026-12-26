/*
 * Source/applicability gate through the real launch.html entry point.
 * Default = NEW synthetic holdout text-only unit, not actual B2 textbook.
 * HUAYU_SOURCE_FIXTURE=/private/path.json additionally checks a verified private
 * teaching-material transcript. All network requests are intercepted. No AI,
 * production read/write, real authentication, or student dispatch.
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '../launch.html'), 'utf8');
const vendor = fs.readFileSync(path.join(__dirname, '../vendor/pinyin-pro-3.29.5.js'), 'utf8');
const index = JSON.parse(fs.readFileSync(path.join(__dirname,'../data/tbcl-2026-index.json'),'utf8'));
const app = 'https://dec23-source-acceptance.test/launch.html';
const cors = {'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const unfamiliar = {
 title: '共用工作室｜本次原創陌生教材（非官方 TBCL 範本）', level:'B2', tbcl:'5',
 text:[
  '社區原先有一間長期閒置的房間。為了讓居民共同使用，里長邀請工匠與志工一起整修。大家先討論空間的用途，再決定如何分配經費。',
  '有人擔心工作室太吵，也有人認為只要訂出時間規則就能解決問題。經過討論，居民決定先試辦一個月，蒐集意見後再調整。'
 ].map(zh=>({sp:'',zh})),
 dialog:[],
 vocab:['閒置','工匠','分配','蒐集','整修','調整'],
 grammar:['為了……','只要……就……'],
 provenance:'Synthetic holdout created specifically for this acceptance test, not claimed to be officially TBCL-reviewed.'
};
unfamiliar.source=['【篇章】',...unfamiliar.text.map(x=>x.zh),'---','【詞彙】','詞語 | 拼音 | 釋義',...[
 ['閒置','xiánzhì','idle'],['工匠','gōngjiàng','craftsperson'],['分配','fēnpèi','allocate'],['蒐集','sōují','collect'],['整修','zhěngxiū','renovate'],['調整','tiáozhěng','adjust']
].map(r=>r.join(' | ')),'---','【語法點】','(一) 為了……','(二) 只要……就……'].join('\n');
// OCR-shaped synthetic control: spaces in numbered grammar headings, metadata,
// example continuations and a numeric place name must not alter the teaching inventory.
const ocrControl={
 title:'社區便利設施｜OCR 分區測試',level:'B2',tbcl:'5',
 vocab:['公園','商場','205 大樓'],grammar:['……，此外，……','由於……'],
 dialog:[],text:[{sp:'',zh:'附近有公園和商場。'},{sp:'',zh:'此外，205 大樓也在附近。'}],
 origins:{core:2,supplement:1},provenance:'Synthetic OCR-shaped test; no private material or official TBCL claim.'
};
ocrControl.source=[
 '【課文：生活環境】',...ocrControl.text.map(x=>x.zh),'---',
 '【生詞表與例句】','No.   生詞   漢語拼音   詞性   英文翻譯','1   公園   gōngyuán   N   park','2   商場   shāngchǎng   N   mall','---',
 '【補充詞彙：地名與景點】','No.   生詞   漢語拼音   英文翻譯','1   205   大樓   èr líng wǔ dàlóu   building 205','---',
 '【語法點：此外的用法與例句】','( 一 )   ……，此外，……','漢語拼音 ： cǐwài','英文翻譯：besides','用法或語境：補充前面的資訊。','例 句 ：','1.   這裡有公園，此外還有圖書館。','---',
 '【語法點：由於的用法與例句】','( 二 )   由 於……','漢語拼音 ： yóuyú','英文翻譯：due to','例 句 ：','1.   由於天氣不好，活動取消了。','---',
 '【語法點：課後練習】','作答說明：請回答問題。','參考答案：不是新語法點。'
].join('\n');
const fixtures = [unfamiliar,ocrControl];
if (process.env.HUAYU_SOURCE_FIXTURE) fixtures.push(JSON.parse(fs.readFileSync(process.env.HUAYU_SOURCE_FIXTURE, 'utf8')));
const normalize=o=>String(o).normalize('NFKC').replace(/\s+/gu,'').replace(/[⋯…]+/gu,'…');
const key=l=>normalize((l.sp||'')+':'+l.zh);
const expectedPlanModules=x=>['ppp-lex','ppp-form',...(x.dialog.length?['ppp-dialog']:[]),...(x.text.length?['ppp-text']:[]),'ppp-cando'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM || process.env.CHROMIUM || undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}), errors=[], blocked=[];
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.dismiss());
  await page.route('**/*', async r=>{
   const q=r.request(),u=new URL(q.url());
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
   if(u.href===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
   if(u.pathname.endsWith('pinyin-pro-3.29.5.js'))return r.fulfill({body:vendor,contentType:'text/javascript'});
   if(u.pathname.endsWith('tbcl-2026-index.json'))return r.fulfill({json:index,headers:cors});
   if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
   const op=u.pathname.split('/').at(-1);
   let json;
   if(op==='token')json={access_token:'fixture',user:{id:'teacher-fixture'}};
   else if(op.endsWith('_dashboard'))json={allowed:true,units:[],links:[],learners:[],work:[]};
   else if(op.endsWith('_history'))json={classes:[],assignments:[],work:[]};
   else if(op.endsWith('_snapshot_list'))json=[];
   else {blocked.push(op);json={ok:false,error:'No actual backend calls permitted'};}
   return r.fulfill({json,headers:cors});
  });
  await page.goto(app);
  await page.locator('#who').fill('isolated@example.test');
  await page.locator('#pass').fill('fixture');
  await page.locator('#form button').click();
  await page.locator('#prep-steps').waitFor({state:'attached'});
  for(const f of fixtures){
   const report=await page.evaluate(f=>{
    const goals=['能理解原文訊息','能用本課說法表達','能在新情境完成任務'];
    const material={...unit,title:f.title,source:f.source,sourceChecked:true,level:f.level,tbcl:f.tbcl,goals,goal:goals[0],minutes:100,method:'溝通型',slides:[],study:[],exam:[]};
    const survey=lessonSurvey(material);
    let scope=typeof materialTeachingScope==='function'?materialTeachingScope(material):null;
    const methods=['溝通型','任務型','構式型'];
    const plans=methods.map(method=>{
     const phases=typeof scopedPppBlueprint==='function'?scopedPppBlueprint(method,100,goals,scope):pppBlueprint(method,100,goals);
     return {method,minutes:phases.reduce((n,x)=>n+x.minutes,0),slotMinutes:phases.flatMap(x=>x.slots).reduce((n,x)=>n+x.minutes,0),
      phases:phases.map(x=>({id:x.id,title:x.title,minutes:x.minutes,integrated:x.integrated===true,targets:x.targets||[],stages:[...new Set(x.slots.map(s=>s.kind))],instruction:x.instruction}))};
    });
    return {vocab:survey.vocab.map(x=>x.w),origins:survey.vocab.reduce((a,w)=>(a[w.origin]=(a[w.origin]||0)+1,a),{}),grammar:survey.grammar,dialog:survey.dialog.map(x=>({sp:x.sp,zh:x.zh})),text:survey.text.map(x=>({sp:x.sp,zh:x.zh})),groups:survey.groups.flatMap(g=>g.words.map(w=>w.w)),warning:survey.warn,scope,plans};
   },f);
   console.log('Source gate:', JSON.stringify({fixture:f.title,provenance:f.provenance,wordCount:report.vocab.length,grammarCount:report.grammar.length,dialogCount:report.dialog.length,textCount:report.text.length,warnings:report.warning,plans:report.plans.map(p=>({method:p.method,minutes:p.minutes,modules:[...new Set(p.phases.map(x=>x.id))],cycles:p.phases.length}))}));
   assert.deepEqual(report.vocab.map(normalize).sort(),f.vocab.map(normalize).sort(),'complete verified vocabulary inventory');
   if(f.origins)assert.deepEqual(report.origins,f.origins,'core and supplementary place-name inventory remain distinct');
   assert.deepEqual(report.grammar.map(normalize).sort(),f.grammar.map(normalize).sort(),'complete verified grammar inventory');
   assert.deepEqual(report.dialog.map(key),f.dialog.map(key),'all original dialogue turns, in order');
   assert.deepEqual(report.text.map(x=>normalize(x.zh)).join(''),f.text.map(x=>normalize(x.zh)).join(''),'all original prose content in order');
   assert.deepEqual(report.groups.map(normalize).sort(),f.vocab.map(normalize).sort(),'every target word assigned');
   for(const plan of report.plans){
    assert.equal(plan.minutes,100);assert.equal(plan.slotMinutes,100);
    const active=[...new Set(plan.phases.map(p=>p.id))];
    assert.deepEqual(active,expectedPlanModules(f),f.title+' must not invent nonexistent source modules');
    for(const p of plan.phases)assert.deepEqual([...p.stages].sort(),p.id==='ppp-cando'?[3]:p.integrated?[2]:[0,1,2],p.title+' separate 3P steps');
    const terms=plan.phases.filter(x=>x.id==='ppp-lex'&&!x.integrated).flatMap(x=>x.targets.map(normalize));
    const patterns=plan.phases.filter(x=>x.id==='ppp-form').flatMap(x=>x.targets.map(normalize));
    assert.deepEqual(terms.sort(),f.vocab.map(normalize).sort(),'complete vocabulary cycles in confirmed plan');
    assert.deepEqual(plan.phases.filter(x=>x.integrated).flatMap(x=>x.targets.map(normalize)).sort(),f.vocab.map(normalize).sort(),'full unit vocabulary integration');
    assert.deepEqual(patterns.sort(),f.grammar.map(normalize).sort(),'complete construction cycles in confirmed plan');
   }
   assert.equal(new Set(report.plans.map(x=>x.phases[0].instruction)).size,3,'methods have distinct rules (not proof of generated activities)');
  }

  const lists=await page.evaluate(()=>{
   const scope=source=>materialTeachingScope({sourceChecked:true,source});
   const plan=x=>scopedPppBlueprint('溝通型',20,['能在新情境運用教材內容'],scope(x)).map(z=>z.id);
   const onlyWords='【生詞】\n詞語 | 拼音 | 釋義\n公園 | gōngyuán | park\n圖書館 | túshūguǎn | library';
   const onlyGrammar='【語法點】\n(一) 如果……就……';
   let fail='';try{plan(onlyWords+'\n---\n【對話】\n');}catch(e){fail=e.message;}
   const numeric=cycleRecurrenceGaps({id:'ppp-lex',targets:['205 大樓','公園'],slots:[{kind:0},{kind:1},{kind:2}]},[{vocab:[{w:'205 大樓'},{w:'公園'}]},{questions:[{prompt:'想去哪裡？',answer:'我要去公園。'}]},{questions:[{prompt:'跟朋友說地點。',answer:'公園入口。'}]}]);
   return {lex:plan(onlyWords),form:plan(onlyGrammar),fail,numeric};
  });
  assert.deepEqual([...new Set(lists.lex)],['ppp-lex','ppp-cando'],'no invented source module for vocabulary-only material');
  assert.deepEqual(lists.form,['ppp-form','ppp-cando'],'no invented source module for construction-only material');
  assert.match(lists.fail,/未能辨識原文/,'explicit dialogue that cannot be read must stop with a source correction');
  assert.deepEqual(lists.numeric.words,['205 大樓'],'numbered place-name targets also get recurrence repair');

  const learner=await page.evaluate(()=>{
   const source='【篇章】\n這家店不僅方便。附近很安靜。這個地方不僅方便，也很安全。此外，還有圖書館。\n---\n【生詞】\n詞語 | 拼音 | 釋義\n方便 | fāngbiàn | convenient\n---\n【補充詞彙：地名】\nNo.   生詞   漢語拼音   英文翻譯\n1   205   大樓   èr líng wǔ dàlóu   building 205\n---\n【語法點】\n( 一 ) 不僅……也……\n( 二 ) ……，此外，……';
   const {reader}=readApprovedStudy({sourceChecked:true,source});
   const model=buildHuayuJourney({reader,title:'合成自學檢查',level:'B2',goals:['能補充資訊'],items:[],tbclConfirmed:true,tbclExtras:[{kind:'w',id:'official-mock',name:'附近',use:true}]});
   return {grammar:model.sections.find(s=>s.id==='structure').blocks[0].lines.map(l=>l.zh),additional:model.sections.find(s=>s.id==='structure').blocks[1].lines.map(l=>l.zh),vocabulary:model.vocabulary.map(w=>({word:w.word,source:w.source,sourceKey:w.sourceKey})),sections:model.sections.map(s=>s.id)};
  });
  assert.deepEqual(learner.grammar,['這個地方不僅方便，也很安全。'],'multi-anchor learner example must include both fixed forms, same sentence');
  assert.deepEqual(learner.additional,['此外，還有圖書館。'],'single marker with punctuation must trace to its original sentence');
  assert.deepEqual(learner.vocabulary,[{word:'方便',source:'教材詞彙',sourceKey:'journeySourceBook'},{word:'205 大樓',source:'教材補充詞彙',sourceKey:'journeySourceBookSupplement'},{word:'附近',source:'TBCL 補充',sourceKey:'journeySourceTbclSupplement'}]);
  assert.deepEqual(learner.sections,['vocabulary','structure','text'],'no invented dialogue in learner journey');
  assert.deepEqual(errors,[]);
  console.log('PASS: isolated actual application source inventory, applicable module selection, time, complete target cycles and distinct rules. Actual AI and human pedagogical approval remain untested.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
