// CHROMIUM_PATH=/path/to/chromium node tests/quick-paper-ui.cjs
const A=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||__dirname+'/../launch.html','utf8');
const app='https://fixture.test',title='週末計畫測試',goal='可以安排週末活動';
const course={title,source:'週末計畫\n小安：週末去哪裡？\n小林：我想去圖書館。',sourceChecked:true,slides:[],study:[],exam:[{type:'reading',prompt:'原先題目',stimulus:'我去圖書館。',options:['甲','乙'],answer:0}],goals:[goal],goal,minutes:50,level:'A2',tbcl:'3',method:'任務型'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage(),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
  const batches=[['reading',5],['reading',4],['listening',5],['listening',4],['speaking',2]];
  let attempt=0,n=0;const errors=[];
  p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
  await ctx.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url());
   if(u.origin===app)return r.fulfill({body:u.pathname.includes('/vendor/')?'':html,contentType:u.pathname.includes('/vendor/')?'application/javascript':'text/html;charset=UTF-8'});
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
   const path=u.pathname.split('/').pop().replace('huayu_launch_','');
   if(path==='huayu-launch'){
    const request=n++,i=attempt===1&&request>=2?request-1:request, [type,count]=batches[i];A(q.postDataJSON().source.includes('恰好 '+count+' 題'));
    if(attempt===0&&i===2)return r.fulfill({status:429,headers,json:{error:'teacher_limit'}});
    if(attempt===1&&request===1)return r.fulfill({headers,json:{draft:{exam:[]}}});
    if(attempt===1&&request===2)A(q.postDataJSON().source.includes('上次回傳'));
    return r.fulfill({headers,json:{draft:{exam:Array.from({length:count},(_,j)=>({type,prompt:'合成測試題 '+j,stimulus:course.source+'\n情境編號 '+i+j,options:['公園','圖書館','車站','學校'],reason:'小林想去圖書館。',answer:'B'}))}}});
   }
   const json={token:{access_token:'fixture'},dashboard:{allowed:true,units:[{id:'fixture',title}],learners:[],links:[],work:[]},history:{classes:[],assignments:[],work:[]},reload:course}[path]||{ok:true};
   return r.fulfill({headers,json});
  });
  await p.goto(app+'/#courses');await p.fill('#who','teacher@example.com');await p.fill('#pass','fake-password');await p.click('#form button');
  await p.getByRole('button',{name:'開啟課程',exact:true}).click();await p.getByRole('link',{name:/學習評量/}).click();
  await p.getByLabel('卷型',{exact:true}).selectOption('half');
  const build=p.getByRole('button',{name:'製作整卷草稿'}),inspect=p.getByRole('button',{name:'整卷檢視'}),dlg=p.getByRole('dialog',{name:'整卷檢視'});
  await build.click();await p.locator('[data-exam-paper-progress]').getByText(/原草稿未更動/).waitFor();A.equal(n,3);
  await inspect.click();await dlg.getByText(/原先題目/).waitFor();await dlg.getByRole('button',{name:'關閉檢視'}).click();
  attempt++;n=0;
  await build.click();await p.getByText(/已製作 20 題草稿/).first().waitFor();A.equal(n,6);
  await inspect.click();await dlg.getByText(/共 20 題/).waitFor();A.equal(await dlg.locator('details').count(),20);await dlg.getByRole('button',{name:'關閉檢視'}).click();
  await p.getByRole('button',{name:'整卷試答（學生視角）'}).click();await p.getByText(/補聽力試題音檔/).first().waitFor();
  A.deepEqual(errors,[]);console.log('PASS teacher entry, atomic 20-item generation, preview, and missing-media trial block');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
