// Network-isolated UI regression for the Band B 20-item draft.
// No provider calls, production sessions, writes, or actual assessment content.
const A=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||__dirname+'/../launch.html','utf8');
const app='https://fixture.test',title='逐題生成測試',goal='可以理解現代社會與科技';
const courseId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const source='現代社會與科技改變日常生活。人們使用科技取得資料與安排工作，也必須考量時間和安全。科技可以提供方便，但需要選擇合適的工具。';
const course={title,source,sourceChecked:true,slides:[],study:[],exam:[{type:'reading',prompt:'原有單元短卷',stimulus:'科技很方便。',options:['是','否'],answer:0}],goals:[goal],goal,minutes:50,level:'B1',tbcl:'4',method:'任務型'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.CHROMIUM,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage(),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
  const calls=[],errors=[],saves=[];let rejectReading=0,rejectListening=0,saved=null,revision=0,sequence=0;
  p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(25000);
  const reject=r=>r.fulfill({headers,json:{draft:{exam:[]},recovery:{repaired:0,issues:[{slot:1,reason:'每個干擾選項都要說明可排除的理由'}]}}});
  await ctx.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url());
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
   if(u.origin===app)return r.fulfill({body:u.pathname.includes('/vendor/')?'':html,contentType:u.pathname.includes('/vendor/')?'application/javascript':'text/html;charset=UTF-8'});
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
   const path=u.pathname.split('/').pop().replace('huayu_launch_',''),args=q.postDataJSON()||{};
   if(path==='huayu-exam-batch'){
    const stage=args.examBatch;A(stage&&stage.band==='B'&&stage.tbcl==='4'&&args.level==='B1'&&args.approved===true);A.deepEqual(stage.goals,[goal]);A.equal(stage.assessmentPrinciples,1);
    const {type,subtype,count,optionCount}=stage;calls.push(structuredClone(stage));
    if(subtype==='b-read-cloze'){A.equal(count,4);A.equal(stage.group,true);}
    else{A.equal(count,1,'independent Band B rows request exactly one');A.equal(stage.group,false);}
    if(['b-read-comprehension','b-list-dialogue','b-list-monologue'].includes(subtype))A.equal(stage.allowPartial,true);
    if(subtype==='b-read-comprehension'&&rejectReading>0){rejectReading--;return reject(r);}
    if(subtype==='b-list-dialogue'&&rejectListening>0){rejectListening--;return reject(r);}
    const rows=Array.from({length:count},(_,j)=>{
     const n=++sequence,cloze=subtype==='b-read-cloze',inference=subtype==='b-read-comprehension'&&!stage.hasInference;
     const prompt=cloze?'第〔'+(j+1)+'〕空應填入哪一項？':type==='speaking'?'請說明科技如何影響你的生活。（測試題 '+n+'）':'科技如何協助第 '+n+' 位使用者？';
     const stimulus=cloze?'科技讓生活〔1〕。人們可以用網路〔2〕資料，也可〔3〕時間，但應注意〔4〕。':subtype==='b-list-dialogue'?'男生：你今天用科技做什麼？\n女生：我用電腦查資料。\n男生：你覺得方便嗎？\n女生：方便。':'測試材料：使用者利用科技查資料，節省時間。第 '+n+' 位使用者也必須確認資料正確。';
     const options=type==='speaking'?[]:['查資料','關機','浪費時間','停止工作'].slice(0,optionCount),reason=type==='speaking'?'科技可以幫我取得資料。':(inference?'【推論】':'【明示資訊】')+'正解有材料提供的線索。';
     return {type,tocflType:subtype,level:'B1',prompt,stimulus,options,answer:type==='speaking'?null:0,reason,authorNotes:{targetSkill:'測試理解',evidence:['科技查資料'],sourceProvenance:'測試資料',distractorRationales:['','錯項二','錯項三','錯項四']}};
    });
    return r.fulfill({headers,json:{draft:{exam:rows},recovery:{repaired:0,issues:[]}}});
   }
   if(path==='exam_paper_draft'){
    if(args.p_action==='load')return r.fulfill({headers,json:{ok:true,data:saved,rev:revision}});
    if(args.p_action==='save'){
     A.equal(args.p_unit,courseId);A.equal(args.p_paper,'half');A.equal(args.p_rev,revision);A.equal(args.p_data.level,'B1');A.equal(args.p_data.tbcl,'4');
     saved=structuredClone(args.p_data);saves.push(saved);revision++;return r.fulfill({headers,json:{ok:true,rev:revision}});
    }
    throw Error('Unexpected paper mutation '+args.p_action);
   }
   A(!['save','snapshot','class_publish'].includes(path),'teacher-only draft must not publish');
   const json={token:{access_token:'fixture',user:{id:'11111111-1111-4111-8111-111111111111'}},dashboard:{allowed:true,units:[{id:courseId,title}],learners:[],links:[],work:[]},history:{classes:[],assignments:[],work:[]},reload:course}[path]||{ok:true};
   return r.fulfill({headers,json});
  });
  await p.goto(app+'/#courses');await p.fill('#who','teacher@example.com');await p.fill('#pass','fake-password');await p.click('#form button');
  await p.getByRole('button',{name:'開啟課程',exact:true}).click();await p.getByRole('link',{name:/學習評量/}).click();
  await p.getByLabel('卷型',{exact:true}).selectOption('half');
  const progress=p.locator('[data-exam-paper-progress]'),stage=(i)=>p.locator('[data-exam-batch-stages] > div').nth(i).locator('button').first();
  const gen=async(i,n)=>{await stage(i).click();await progress.getByText(new RegExp('整卷 '+n+'／20 題')).waitFor();A.equal(await p.evaluate(()=>unit.exam.length),n);A.equal(saved.items.length,n);};
  await gen(0,4);A.equal(new Set(saved.items.map(x=>x.group)).size,1);A(saved.items.every(x=>x.paperBatch==='B:half:0:0'));
  await gen(1,5);A.equal(calls.at(-1).hasInference,false);A.equal(saved.items[4].paperBatch,'B:half:1:0');A.match(saved.items[4].reason,/^【推論】/);
  // Simulate a real resumed draft: load persisted rows, not a recreated exercise batch.
  const firstFive=JSON.stringify(saved.items);await p.getByRole('button',{name:'讀回評量草稿',exact:true}).click();await p.getByText(/已讀回.*不必再生成/).first().waitFor();
  A.equal(await p.evaluate(()=>unit.exam.length),5);
  rejectReading=2;const rev=revision;await stage(1).click();await progress.getByText(/未完成：/).waitFor();A.equal(revision,rev);A.equal(JSON.stringify(saved.items),firstFive);A.equal(await p.evaluate(()=>unit.exam.length),5);A.equal(calls.at(-1).hasInference,true);A.match(calls.at(-1).revision,/干擾選項/);
  for(let n=6;n<=9;n++)await gen(1,n);
  A.equal(JSON.stringify(saved.items.slice(0,5)),firstFive);A(calls.filter(x=>x.subtype==='b-read-comprehension').slice(1).every(x=>x.hasInference===true));A(calls.at(-1).avoid.includes(saved.items[4].prompt));A.equal(await stage(1).isDisabled(),true);
  await gen(2,10);const firstTen=JSON.stringify(saved.items);rejectListening=2;const rev2=revision;await stage(2).click();await progress.getByText(/未完成：/).waitFor();A.equal(revision,rev2);A.equal(JSON.stringify(saved.items),firstTen);
  for(let n=11;n<=14;n++)await gen(2,n);for(let n=15;n<=18;n++)await gen(3,n);await gen(4,19);await gen(5,20);
  A.equal(JSON.stringify(saved.items.slice(0,10)),firstTen);A.equal(revision,17);A.equal(new Set(saved.items.map(x=>x.itemId)).size,20);
  A.deepEqual(saved.items.reduce((acc,x)=>(acc[x.type]=(acc[x.type]||0)+1,acc),{}),{reading:9,listening:9,speaking:2});
  A.equal(saved.items.filter(x=>x.paperBatch==='B:half:1:0').length,5);A.equal(saved.items.filter(x=>x.paperBatch==='B:half:2:0').length,5);A.equal(saved.items.filter(x=>x.paperBatch==='B:half:3:0').length,4);
  A.equal(calls.filter(x=>x.subtype==='b-read-cloze').length,1);A.equal(await stage(0).isDisabled(),true);
  await p.getByRole('button',{name:'整卷檢視',exact:true}).click();const dlg=p.getByRole('dialog',{name:'整卷檢視'});await dlg.getByText(/共 20 題/).waitFor();A.equal(await dlg.locator('details').count(),20);await dlg.getByRole('button',{name:'關閉整卷檢視'}).click();
  await p.getByLabel('卷型',{exact:true}).selectOption('lesson');A.match(await p.locator('#exam').innerText(),/原有單元短卷/);
  A.deepEqual(errors,[]);console.log('PASS Band B 20-item staged single-question generation, original 4-item cloze intact, persistent prior rows/review metadata after rejection and resume, inference flag, source level, separate short assessment.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
