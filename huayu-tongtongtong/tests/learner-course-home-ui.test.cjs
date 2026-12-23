const test=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const dir=path.join(__dirname,'..');
const id=i=>'00000000-0000-0000-0000-'+String(i).padStart(12,'0');
test('learner course home opens only server listed links, paginates units, and preserves safe labels',async()=>{
 const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.setContent('<main id="portal"></main>');
  await page.addStyleTag({path:path.join(dir,'course-home.css')});
  await page.addScriptTag({path:path.join(dir,'course-home.js')});
  const base={classId:id(1),classLabel:'甲班',seat:'1',kind:'study',progress:'not_started',attempts:0,completedAttempts:0};
  const rows=[{...base,link:id(10),unit:id(20),materialId:id(2),materialTitle:'週末計畫',title:'自學教材',order:'2026-12-01',progress:'ongoing',attempts:2,completedAttempts:1},
   {...base,link:id(11),unit:id(21),materialId:id(2),materialTitle:'週末計畫',title:'單元評量',kind:'exam',progress:'done',attempts:1,completedAttempts:1,order:'2026-12-01'},
   {...base,link:id(12),unit:id(22),materialId:id(3),materialTitle:'認識臺灣',title:'<img src=x onerror=alert(1)>',order:'2026-12-02'},
   {...base,classId:id(4),classLabel:'乙班',link:id(13),unit:id(23),materialId:id(2),materialTitle:'週末計畫',title:'另一班的自學',order:'2026-12-01'}];
  await page.evaluate(data=>{window.opened=[];HuayuCourseHome.mount(document.querySelector('#portal'),data,{onOpen:id=>opened.push(id)});},rows);
  assert.equal(await page.locator('.course-home-class').count(),2);
  const a=page.locator('.course-home-class').first(),b=page.locator('.course-home-class').last();
  assert.equal(await a.locator('progress').getAttribute('value'),'1');
  assert.equal(await a.locator('[data-course-link]').count(),2);
  assert.equal(await b.locator('[data-course-link]').count(),1);
  await a.getByRole('button',{name:'接續活動'}).click();
  assert.deepEqual(await page.evaluate(()=>opened),[id(10)]);
  await a.getByRole('button',{name:'下一單元'}).click();
  assert.equal(await a.locator('h3').textContent(),'第 2／2 單元：認識臺灣');
  assert.equal(await a.locator('img').count(),0);
  assert.equal(await a.locator('h4').textContent(),'自學｜<img src=x onerror=alert(1)>');
  assert.equal(await b.locator('h3').textContent(),'第 1／1 單元：週末計畫');
  await a.getByRole('button',{name:'開始活動'}).click();assert.deepEqual(await page.evaluate(()=>opened),[id(10),id(12)]);
  await a.getByRole('button',{name:'上一單元'}).click();assert.equal(await a.locator('h3').textContent(),'第 1／2 單元：週末計畫');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 }finally{await browser.close();}
});
test('main app continues through the established token open; no direct portal button on exam question page',()=>{
 const s=fs.readFileSync(path.join(dir,'launch.html'),'utf8');
 assert.match(s,/api\('course_open',\{p_link:id\}\)/);
 assert.match(s,/api\('open',\{p_token:t.token\}\)/);
 assert.match(s,/if\(courseHomeSession&&!wasSeat\)\{await openCourseHome\(\);return;\}/);
 const examQuestion=s.slice(s.indexOf(' function page(){const x=items[i],last='),s.indexOf(' function page(){const x=items[i],last=')+9000);
 assert(!examQuestion.includes('courseHomeBack('));
});
