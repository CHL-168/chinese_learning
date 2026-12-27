const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||require('path').join(__dirname,'../launch.html'),'utf8');
const origin='https://chl-168.github.io/chinese_learning/huayu-tongtongtong/launch.html';
const teacher='11111111-1111-4111-8111-111111111111', lessonId='22222222-2222-4222-8222-222222222222';
const material='33333333-3333-4333-8333-333333333333', token='f'.repeat(64);
const bucket='huayu-slide-scenes', legacy='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
const source='臺灣有許多交通工具。朋友打算搭乘高鐵前往南部。老師請大家一起介紹這些交通工具。';
const fixture={id:lessonId,title:'認識臺灣',source,sourceChecked:true,goals:['能說明臺灣的交通方式。'],tbcl:'5',level:'B2',method:'任務型',minutes:120,materialLibraryId:material,study:[],exam:[],
 slides:[
  {title:'看圖說交通',image:legacy,sceneRequired:true,sceneDescription:'兩人在車站等車',lessonTiming:{phaseId:'ppp-lex'},questions:[{prompt:'圖中有什麼？'}]},
  {title:'再練習',image:legacy,sceneRequired:true,sceneDescription:'重新練習',lessonTiming:{phaseId:'ppp-lex'},questions:[{prompt:'他們去哪裡？'}]},
  {title:'句型練習',lessonTiming:{phaseId:'ppp-form'},sceneDescription:'一位青年在搭車',questions:[{prompt:'你搭什麼去？'}]}
 ]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.HUAYU_CHROME||undefined,args:['--no-sandbox']});
 try{
 const ctx=await b.newContext({acceptDownloads:true}), errors=[], files=new Map(),meta=new Map(), posts=[], reads=[];
 let failRead=false, current=structuredClone(fixture), approved=structuredClone(fixture), draft=null, imageCalls=0, revision=0;
 await ctx.route('**/*',r=>r.abort());
 await ctx.route(origin,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
 await ctx.route('https://*.supabase.co/**',async r=>{
  const q=r.request(), method=q.method(),path=new URL(q.url()).pathname,op=path.split('huayu_launch_').pop();
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
  if(method==='OPTIONS')return r.fulfill({status:204,headers});
  const auth=q.headers().authorization;
  assert.equal(q.headers().apikey?.startsWith('sb_publishable_'),true);
  if(path.startsWith('/storage/v1/')){
   const key=path.split('/'+bucket+'/')[1];
   if(method==='POST'){
    assert.equal(auth,'Bearer teacher');
    assert.equal(q.headers()['x-upsert'],'false');assert(!files.has(key));
    files.set(key,{body:q.postDataBuffer(),type:q.headers()['content-type']});posts.push(key);
    return r.fulfill({headers,json:{Key:bucket+'/'+key}});
   }
   reads.push(key);const row=files.get(key);
   if(failRead||!row)return r.fulfill({status:403,headers,json:{}});
   return r.fulfill({headers,contentType:row.type,body:row.body});
  }
  const args=q.postDataJSON()||{};let json={};
  if(path.startsWith('/auth/'))json=args.email==='teacher@example.test'?{access_token:'teacher',user:{id:teacher}}:{access_token:'learner'};
  else if(op==='dashboard')json={allowed:true,units:[fixture],learners:[],links:[]};
  else if(op==='history')json={classes:[{id:'class1',label:'甲班'}],work:[]};
  else if(op==='reload')json=current;
  else if(op==='material_library')json={items:[{id:material,title:'認識臺灣'}]};
  else if(op==='material_packages')json=args.p_unit?current:[];
  else if(op==='class_links')json={links:[]};
  else if(op==='snapshot_list')json=[];
  else if(op==='item_review')json={ok:true,work:[]};
  else if(op==='slide_image_storage_status')json={ok:true,bucket,maxImageBytes:1048576,maxDraftBytes:16000000};
  else if(op==='slide_image_asset'){
   if(args.p_action==='register'){
    assert.equal(auth,'Bearer teacher');assert(files.has(args.p_path));assert(reads.includes(args.p_path));
    assert.equal(args.p_material,material);meta.set(args.p_id,args.p_path);
    json={ok:true,id:args.p_id,path:args.p_path};
   }else if(args.p_action==='resolve'){
    if(auth==='Bearer learner')assert.equal(args.p_token,token);
    json={ok:true,assets:args.p_ids.flatMap(id=>meta.has(id)?[{id,path:meta.get(id)}]:[])};
   }else if(args.p_action==='catalog'){
    assert.equal(auth,'Bearer teacher');assert.equal(args.p_material,material);
    json={ok:true,assets:[...meta].map(([id,path])=>({id,path,uses:[{kind:'draft',title:'認識臺灣',slides:[1,2]}]}))};
   }
  }else if(op==='prep_drafts'){
   if(args.p_action==='save'){assert.equal(args.p_revision,revision||null);assert.equal(args.p_id,revision?'44444444-4444-4444-8444-444444444444':null);draft=structuredClone(args.p_data);json={id:'44444444-4444-4444-8444-444444444444',revision:++revision}}
   else if(args.p_action==='read')json={id:args.p_id,revision,snapshot:draft};
   else json={items:draft?[{id:'44444444-4444-4444-8444-444444444444',title:'認識臺灣',step:4,revision}]:[]};
  }else if(path.endsWith('/huayu-slide-media')){imageCalls++;json={image:legacy};}
  else if(op==='classroom_question'&&args.p_action==='read'){assert.equal(args.p_token,token);json={ok:true,title:approved.title,slides:approved.slides};}
  return r.fulfill({headers,json});
 });
 const login=async(p,user='teacher@example.test')=>{
  await p.locator('#who').fill(user);await p.locator('#pass').fill('fixture');await p.locator('#form button').click();
 };
 const p=await ctx.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin);await login(p);await p.locator('#prep-library').click();
 await p.locator('article').getByText('開啟課程',{exact:true}).click();
 await p.evaluate(()=>{showStage('materials');prepShow(4,false)});
 await p.getByRole('button',{name:/把舊圖移至圖片庫/}).click();
 await p.waitForFunction(()=>unit?.slides[0].imageId);
 const ids=()=>p.evaluate(()=>unit.slides.map(s=>s.imageId));
 const [id,id2]=await ids();assert.equal(id,id2);assert.equal(posts.length,1);
 assert.equal(await p.evaluate(()=>unit.slides[0].image),undefined);
 assert.deepEqual(files.get(posts[0]).body,Buffer.from(legacy.split(',')[1],'base64'));
 await p.locator('#deck .deck-scene img').waitFor({state:'visible'});
 await p.getByText('圖片庫：固定編號、路徑與已儲存使用頁',{exact:true}).click();
 await p.getByText('認識臺灣（草稿）：第 1、2 頁',{exact:true}).waitFor();
 await p.locator('#preview-classroom').click();
 await p.locator('.classroom-slide img').waitFor({state:'visible'});
 await p.getByRole('button',{name:'關閉預覽'}).click();
 p.once('dialog',d=>d.accept());await p.locator('#start-classroom').click();
 await p.locator('.classroom-slide img').waitFor({state:'visible'});
 await p.getByRole('button',{name:'結束投影'}).click();
 const dlPromise=p.waitForEvent('download');await p.locator('#download-slides').click();
 const htmlFile=fs.readFileSync(await (await dlPromise).path(),'utf8');
 assert(htmlFile.includes(legacy));assert(!htmlFile.includes(id));
 const batch=p.locator('[data-scene-phase="form"]');
 await batch.locator('summary').click();
 await batch.getByRole('button',{name:/句型教學：生成這階段/}).click();
 await p.waitForFunction(()=>unit?.slides[2].imageId&&!sceneBatchRun);assert(draft.unit.slides[2].imageId);assert.equal(draft.unit.slides[2].imageId,await p.evaluate(()=>unit.slides[2].imageId));
 assert.equal(imageCalls,1);assert.equal(posts.length,2);
 // A fresh tab has no sessionStorage or in-memory scene cache. Open the
 // automatically checkpointed private draft before any manual save action.
 const fresh=await ctx.newPage();fresh.on('pageerror',e=>errors.push(e.message));await fresh.goto(origin);await login(fresh);await fresh.locator('#prep-material-library').click();await fresh.getByRole('button',{name:'繼續備課',exact:true}).click();await fresh.waitForFunction(id=>unit.slides[2]?.imageId===id,draft.unit.slides[2].imageId);assert.equal(imageCalls,1);assert.equal(posts.length,2);await fresh.close();
 // Replacement is a new immutable object; a failed authenticated read must keep the prior UUID.
 await p.locator('#toggle-slide-edit').click();
 const details=p.locator('[data-scene-edit]');await details.locator('summary').click();
 failRead=true;
 await details.getByRole('button',{name:'重新生成情境圖'}).click();
 await p.waitForFunction(()=>document.getElementById('note').textContent.includes('未能存入或驗證圖片庫'));
 assert.equal((await ids())[0],id);assert.equal(meta.size,2);
 failRead=false;
 await details.getByRole('button',{name:'重新生成情境圖'}).click();
 await p.waitForFunction(id=>unit.slides[0].imageId!==id,id);
 const [replacement,sharedOld]=await ids();
 assert.equal(sharedOld,id);assert.notEqual(replacement,id);assert(meta.has(id)&&meta.has(replacement));
 // Persist two different image versions, and preserve an old approved inline packet unchanged.
 current=await p.evaluate(()=>structuredClone(unit));assert.equal(approved.slides[0].image,legacy);
 approved=structuredClone(current);approved.slides[0].imageId=id;
 await p.evaluate(()=>savePrepAndLeave());
 assert(draft.unit.slides.every(s=>!s.image&&s.imageId));assert(!JSON.stringify(draft).includes('data:image/'));
 await p.getByRole('button',{name:'繼續備課',exact:true}).click();
 await p.waitForFunction(id=>unit.slides[0].imageId===id,replacement);
 const student=await ctx.newPage();student.on('pageerror',e=>errors.push(e.message));
 await student.goto(origin+'#slides='+token);await login(student,'habcdefabcdefabc');
 await student.locator('#class-read-deck img').waitFor({state:'visible'});
 assert((await student.locator('#class-read-deck img').getAttribute('src')).startsWith('data:image/png'));
 assert.equal(await student.locator('#class-read-deck [data-slide-asset]').getAttribute('data-slide-asset'),id);
 assert.deepEqual(errors,[]);
 console.log('PASS owner upload+readback+verify; same old image reused on two slides; stored IDs survive reopen; replacement does not change old version; failure keeps old image; preview/projector/offline and class share');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
