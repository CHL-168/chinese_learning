const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const teacherTimed=process.env.TEST_TIMED_REVIEW_RELEASE==='1';
const app='https://whole-review-fixture.test',html=fs.readFileSync(__dirname+'/../launch.html','utf8'),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
const id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0'),courseId=id(1),classId=id(2),reviewId=id(3),approvedId=id(4),owner=id(5),studentId=id(6),work=id(7),token='a'.repeat(64);
const source='課文原始教材。'.repeat(20),goal='能回答教材重點',course={title:'課堂材料',source,sourceChecked:true,slides:[],study:[],exam:[{type:'reading',prompt:'原先題目',stimulus:source,options:['甲','乙'],answer:0}],goals:[goal],goal,minutes:50,level:'A2',tbcl:'3',method:'任務型'};
const banks=Array.from({length:3},(_,k)=>({bank:id(k+10),material:id(k+20),title:'教材'+(k+1),level:'A2',rows:Array.from({length:20},(_,j)=>({index:j+1,block:j+1,item:{type:'reading',prompt:'教材'+(k+1)+'原題'+j,stimulus:'已核准篇章',options:['甲','乙'],answer:0,reason:'原解析',authorNotes:{private:'教師解題'}}}))}));
const catalog=banks.map(b=>({bank:b.bank,material:b.material,title:b.title,level:b.level,count:b.rows.length,created:'2026-12-23T00:00:00Z'}));
let saved=null,snapshot=null,issued=false,cursor=0,done=false;
const state=()=>({ok:true,work_id:work,next_index:cursor,total:50,ready:cursor===50,done,score:50,notes:[]});
const rowFor=r=>{const b=banks.find(x=>x.bank===r.bank),row=b.rows.find(x=>x.index===r.index);return {...row,bank:b.bank,title:b.title,level:b.level,material:b.material};};
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 async function setup(p,teacher){
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(10000);
  await p.route('**/*',async r=>{
   if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,app))return;
   const req=r.request(),u=new URL(req.url());if(u.origin===app)return r.fulfill({body:u.pathname.includes('/vendor/')?'':html,contentType:u.pathname.includes('/vendor/')?'application/javascript':'text/html; charset=utf-8'});
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
   const a=req.postDataJSON()||{},path=u.pathname.split('/').pop().replace('huayu_launch_','');let json={ok:true};
   if(path==='token')json={access_token:'fixture',user:{id:teacher?owner:studentId}};
   if(path==='dashboard')json={allowed:true,units:[{id:courseId,title:course.title}],learners:[],links:[],work:[]};
   if(path==='history')json={classes:[{id:classId,label:'驗收班'}],work:[],assignments:[]};
   if(path==='class_links')json={links:[]};
   if(path==='reload')json=course;
   if(path==='review_paper'){
    assert.equal(teacher,true);
    if(a.p_action==='catalog')json=catalog;
    else if(a.p_action==='list')json=saved?[{id:reviewId,title:saved.title,created:'2026-12-23T00:00:00Z'}]:[];
    else if(a.p_action==='pick'){assert.equal(a.p_banks.length,3);json=banks;}
    else if(a.p_action==='save'){assert.equal(a.p_data.refs.length,50);assert.equal(new Set(a.p_data.refs.map(x=>x.bank+':'+x.index)).size,50);saved={id:reviewId,title:a.p_data.title,data:{refs:a.p_data.refs,rows:a.p_data.refs.map(rowFor)}};json=saved;}
    else if(a.p_action==='load')json=saved;
   }
   if(path==='snapshot'){assert.equal(teacher,true);assert.equal(a.p_data.examPaper,'review');assert.equal(a.p_data.examTimeMinutes,teacherTimed?60:undefined);assert.equal(a.p_data.reviewPaperId,reviewId);assert.equal(a.p_data.exam.length,50);assert.deepEqual(a.p_data.exam,saved.data.rows.map(({bank,item})=>{const{authorNotes,...q}=item;return {...q,reviewSourceBank:bank}}));snapshot=a.p_data;json={id:approvedId,kind:'exam'};}
   if(path==='publish_class'){assert.deepEqual(a,{p_class:classId,p_unit:approvedId,p_kind:'exam'});assert.ok(snapshot);issued=true;json={id:id(8),token};}
   if(path==='open'){assert.equal(teacher,false);assert.ok(issued);json={kind:'exam',examPaper:'review',title:snapshot.title,items:snapshot.exam.map(({type})=>({type}))};}
   if(path==='attempts')json={ok:true,current:{id:work,number:1,done},attempts:[],...state()};
   if(path==='item_review')json={ok:true,work_id:work,items:[]};
   if(path==='exam_group'){assert.equal(a.p_index,cursor);json={available:false};}
   if(path==='exam_play'){if(a.p_action==='review'){assert.equal(done,true);json={ok:true,items:snapshot.exam};}else{assert.equal(a.p_index,cursor);const {answer,reason,...question}=snapshot.exam[cursor];json={ok:true,used:0,limit:0,startedAt:new Date().toISOString(),question};}}
   if(path==='exam_forward'){if(a.p_action==='commit'){assert.equal(a.p_index,cursor);assert.equal(a.p_choice,0);cursor++;}if(a.p_action==='submit'){assert.equal(cursor,50);done=true;}json=state();}
   if(path==='activity_media_asset')json={ok:true,media:{},assets:[]};
   assert.ok(!path.includes('huayu-exam-batch'),'50-question review must not generate any questions');
   return r.fulfill({headers,json});
  });
  return errors;
 }
 const teacher=await browser.newPage(),te=await setup(teacher,true);
 await teacher.goto(app+'/#courses');await teacher.fill('#who','teacher@example.test');await teacher.fill('#pass','fixture-password');await teacher.click('#form button');
 await teacher.getByRole('button',{name:'開啟課程',exact:true}).click();await teacher.getByRole('link',{name:/學習評量/}).click();
 await teacher.locator('#exam-review-paper').click();const d=teacher.locator('[data-review-paper]');
 for(const b of banks)await d.getByLabel('勾選教材 '+b.title).check();
 const inputs=d.locator('input[type=number]');await inputs.nth(0).fill('50');await inputs.nth(1).fill('0');await inputs.nth(2).fill('0');
 await d.getByLabel('評量名稱').fill('已審核教材總複習');await d.getByRole('button',{name:'用已審核題目組卷'}).click();await d.getByText(/50 題已組好/).waitFor();
 await d.getByRole('button',{name:'另存為總複習評量'}).click();
 if(teacherTimed)await d.locator('[data-exam-time-minutes]').selectOption('60');await d.getByRole('button',{name:'核准內容',exact:true}).click();await d.getByText(/已核准總複習；尚未發放/).waitFor();assert.ok(!issued);await d.getByLabel('總複習發放班級').selectOption(classId);await d.getByRole('button',{name:'發放給學生',exact:true}).click();await d.getByText(/已發給指定班級/).waitFor();
 assert.ok(issued);assert.deepEqual(te,[]);
 if(teacherTimed){console.log('PASS teacher timed 50 review: exact 60 minute snapshot and unchanged questions');return;}
 const student=await browser.newPage({viewport:{width:390,height:844}}),se=await setup(student,false);
 await student.goto(app+'/launch.html#a='+token);await student.fill('#who','h000000000000001');await student.fill('#pass','fixture-password');await student.getByRole('button',{name:'登入',exact:true}).click();await student.locator('#begin').click();
 for(let i=0;i<50;i++){await student.getByRole('heading',{name:snapshot.exam[i].prompt,exact:true}).waitFor();assert.equal(await student.locator('#back').count(),0);await student.locator('[name=choice][value="0"]').check();await student.locator('#go').click();}
 await student.locator('#exam-submit').click();await student.getByRole('heading',{name:'結束考試，請查看評量結果',exact:true}).waitFor();await student.locator('#exam-view-result').click();await student.getByRole('heading',{name:'已交卷',exact:true}).waitFor();assert.equal(done,true);assert.deepEqual(se,[]);
 console.log('PASS: actual HTML teacher selects three approved banks, saves 50 unchanged questions, selects class, publishes; student fixed login answers 50 in order and submits (mock network).');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
