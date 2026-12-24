const A=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../launch.html'),'utf8');
const app='https://material-isolated.test/',materials=new Map(),courses=new Map(),calls=[],faults=[];
const classes=[{id:'class-a',label:'甲班'},{id:'class-b',label:'乙班'}];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const page=await b.newPage();page.on('pageerror',e=>faults.push(e.stack));page.on('dialog',d=>d.accept());
 page.setDefaultTimeout(8000);
 const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
 try{
 await page.route('**/*',async r=>{
  const req=r.request(),url=req.url(),path=new URL(url).pathname;
  if(url===app)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
  if(req.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  if(req.method()!=='POST')return r.fulfill({status:404,body:''});
  const x=req.postDataJSON()||{};let json={},status=200;
  calls.push({path,action:x.p_action});
  if(path==='/auth/v1/token')json={access_token:'mock-only',user:{id:'mock-user'}};
  else if(path.endsWith('_dashboard'))json={allowed:true,units:[],learners:[],links:[],work:[]};
  else if(path.endsWith('_history'))json={classes,assignments:[],work:[]};
  else if(/_(snapshot_list|class_links|item_review|library_archive|material_readiness)$/.test(path))json={ok:true,items:[]};
  else if(path.endsWith('_material_packages'))json=[];
  else if(path.endsWith('_prep_drafts')&&x.p_action==='list')json={items:[]};
  else if(path.endsWith('_material_library')){
   if(x.p_action==='list')json={items:[...materials].map(([id,m])=>({id,title:m.title}))};
   else if(x.p_action==='save'){const id=x.p_id||'mock-mat-'+materials.size;materials.set(id,x.p_data);json={id};}
   else if(x.p_action==='read')json=materials.get(x.p_id);
  }else if(path.endsWith('_course_assignments')){
   if(x.p_action==='list')json={items:[...courses.values()]};
   else if(x.p_action==='save'){const id=[x.p_material,x.p_class].join(':');courses.set(id,{id,material:x.p_material,class:x.p_class,title:materials.get(x.p_material).title});json={id};}
   else if(x.p_action==='archive'){courses.delete(x.p_id);json={id:x.p_id};}
  }else {status=404;faults.push('unmocked POST: '+path);}
  return r.fulfill({status,json,headers:cors});
 });
 async function login(){
  if(await page.locator('#who').isVisible()){await page.locator('#who').fill('test@example.test');await page.locator('#pass').fill('fake');await page.locator('#form button').click();}
  await page.locator('#prep-steps').waitFor();
 }
 async function seed(title,contents){await page.evaluate(({title,contents})=>{active='';newSource(contents,title);syncHeader();sourceReview.checked=sourceReview.parts.map(()=>true);drawSourceReview();prepShow(1,false);},{title,contents});}
 await page.goto(app);await login();await seed('週末甲','【對話】\n你想去哪裡？\n\n---\n\n【課文】\n我們去商店。');
 await page.locator('.material-main-edit').click();
 await page.locator('.unit-editor').fill('你想去哪裡？\n我想去公園。');
 await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem(prepUserKey)||'{}').materialEdit?.value?.includes('公園'));
 await page.reload();await login();
 A.match(await page.locator('.unit-editor').inputValue(),/公園/);
 await page.getByRole('button',{name:'套用修改',exact:true}).click();
 A.deepEqual(await page.evaluate(()=>sourceReview.checked),[false,true]);
 await page.getByRole('button',{name:'確認這區',exact:true}).click();
 await page.locator('#archive-material').click();
 await page.waitForFunction(()=>unit.materialLibraryId==='mock-mat-0');
 A.match(materials.get('mock-mat-0').source,/公園/);
 await seed('週末乙','【課文】\n我星期六去旅行。');
 await page.locator('#archive-material').click();
 await page.waitForFunction(()=>unit.materialLibraryId==='mock-mat-1');
 await page.locator('#prep-material-library').click();
 await page.locator('#material-library-results article').filter({hasText:'週末甲'}).getByRole('button',{name:'從教材備課',exact:true}).click();
 await page.waitForFunction(()=>unit.materialLibraryId==='mock-mat-0');
 A.match(await page.locator('#file-name').innerText(),/不需重新辨識/);
 A.equal(await page.evaluate(()=>sourceReview.checked.every(Boolean)),true);
 await page.locator('#prep-library').click();
 const c=page.locator('[data-assignment-class]'),m=page.locator('[data-assignment-material]');
 for(const [className,id] of [['class-a','mock-mat-0'],['class-b','mock-mat-0'],['class-a','mock-mat-1']]){
  await c.selectOption(className);await m.selectOption(id);
  await page.getByRole('button',{name:'新增班級課程',exact:true}).click();
  await page.getByRole('button',{name:'本班已安排這份教材',exact:true}).waitFor();
 }
 A.equal(courses.size,3);
 const langs=['en','vi','id','ja','zh-Hant'], names=['View class releases and learning records','Xem bài đã phát và hồ sơ học của lớp','Lihat pembagian dan riwayat belajar kelas','クラスの配布・学習記録を確認','查看本班發放與學習紀錄'];
 for(let k=0;k<langs.length;k++){await page.locator('#aom-interface-language').selectOption(langs[k]);
  const card=page.locator('#course-assignment-results article').filter({hasText:'甲班｜週末甲'});
  A.equal(await card.count(),1);await card.locator('..').getByRole('button',{name:names[k],exact:true}).waitFor();
  A.equal(courses.size,3);A.equal(materials.size,2);
 }

 await page.locator('#course-assignment-results article').filter({hasText:'甲班｜週末甲'}).getByRole('button',{name:'移除這項安排'}).click();
 await page.waitForFunction(()=>document.querySelectorAll('#course-assignment-results article').length===2);
 A.deepEqual([...courses.keys()].sort(),['mock-mat-0:class-b','mock-mat-1:class-a']);
 A.equal(materials.size,2);
 A.deepEqual(faults,[]);
 A.equal(calls.some(x=>/publish|ocr|recognition|teaching-draft|_save$/.test(x.path)),false);
 console.log('PASS: in-card unsaved input survives refresh; applying clears only that section; standalone material save/reuse without OCR; 1 material→2 classes and 2 materials→1 class; selective removal and no publish.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
