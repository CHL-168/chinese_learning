const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='https://r98-teacher-ux.test/',html=fs.readFileSync(path.join(root,'launch.html'),'utf8');
const teacher='11111111-1111-4111-8111-111111111111',courseId='22222222-2222-4222-8222-222222222222';
const source='【詞彙】\n科技 | kējì | technology\n使用 | shǐyòng | use\n---\n【篇章】\n現代學生可以使用科技學習，也可以與其他同學一起討論。在不同情境中，工具協助他們完成任務，但是仍然需要理解教材的內容並且練習。';
const course={title:'既有 B1 教材',source,sourceChecked:true,goals:['說明科技在生活中的使用'],goal:'說明科技在生活中的使用',method:'構式型',level:'B1',tbcl:'4',minutes:50,slides:[],study:[],exam:[]};
(async()=>{const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM,args:['--no-sandbox']});
try{for(const width of [1440,820,390]){
 const ctx=await browser.newContext({viewport:{width,height:900},acceptDownloads:true}),p=await ctx.newPage(),errors=[],mutations=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 p.on('dialog',d=>d.accept());
 const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
 await p.route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url()),op=u.pathname.split('/').pop().replace('huayu_launch_','');
  if(u.href===origin)return r.fulfill({body:html,contentType:'text/html'});
  if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,origin))return;
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
  if(!u.hostname.endsWith('.supabase.co'))return r.abort();
  const a=q.postDataJSON()||{};let json={ok:true};
  if(op==='token')json={access_token:'fixture',user:{id:teacher}};
  else if(op==='dashboard')json={allowed:true,units:[{id:courseId,title:course.title,level:'B1',slides:1,study:1,exam:1,changed:'2026-12-27'}],learners:[],links:[],work:[]};
  else if(op==='history')json={classes:[],assignments:[],work:[]};
  else if(op==='reload')json=course;
  else if(op==='snapshot_list'||op==='material_packages')json=[];
  else if(op==='library_archive')json={items:[],ids:[]};
  else if(op==='class_links')json={links:[]};
  else if(op==='rate_status')json={teacher:0,teacher_limit:500,site:0,site_limit:3000};
  else if(op.includes('huayu-')||['save','snapshot','publish_class'].includes(op)||['save','discard','publish'].includes(a.p_action)){mutations.push([op,a.p_action]);throw Error('No paid AI or private writes in this fixture');}
  return r.fulfill({headers,json});
 });
 await p.goto(origin);await p.locator('#who').fill('teacher@example.test');await p.locator('#pass').fill('fixture');await p.locator('#form button').click();await p.locator('#prep-steps').waitFor();
 const mgmt=p.locator('.teacher-management'),cards=mgmt.locator('.teacher-management-card');assert.equal(await cards.count(),3);
 const checkCards=async()=>{await p.mouse.move(0,0);const g=await mgmt.evaluate(e=>{const c=[...e.querySelectorAll('.teacher-management-card')].map(x=>{const r=x.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:r.height,background:getComputedStyle(x).backgroundColor,overflow:x.scrollWidth>x.clientWidth+1}});return {c,bottom:e.getBoundingClientRect().bottom,prep:document.querySelector('.prep-overview').getBoundingClientRect().top,width:innerWidth,docWidth:document.documentElement.scrollWidth}});assert(g.bottom<=g.prep);assert.equal(g.c[0].background,g.c[1].background);assert.notEqual(g.c[0].background,g.c[2].background);assert(g.c.every(x=>x.height>=60&&!x.overflow&&x.left>=0&&x.right<=g.width+1));assert(g.docWidth<=g.width+1);assert.equal(g.c[0].top,g.c[1].top);if(width===390){assert(g.c[2].top>=g.c[0].bottom);assert(g.c[2].right>=g.c[1].right-1);}else assert.equal(g.c[0].top,g.c[2].top);};
 if(width===390){assert.equal(await p.locator('#staff-navigation-toggle').getAttribute('aria-expanded'),'false');assert.equal(await p.locator('#staff-primary-nav').isVisible(),false);}
 await checkCards();if(process.env.HUAYU_R99_SCREEN_DIR){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:path.join(process.env.HUAYU_R99_SCREEN_DIR,width+'.png')});}
 for(const [locale,expected] of [['en','Course management'],['vi','Quản lý khóa học'],['id','Pengelolaan kursus'],['ja','コース管理']]){await p.locator('#aom-interface-language').selectOption(locale);await p.getByRole('button',{name:expected,exact:true}).waitFor();await checkCards();}
 await p.locator('#aom-interface-language').selectOption('zh-Hant');
 await p.locator('#prep-material-library').click();assert.equal(await p.locator('#panel-material-library').evaluate(e=>e.open),true);assert.equal(await p.locator('#prep-material-library').getAttribute('aria-current'),'page');
 await p.locator('#prep-accounts').click();assert.equal(await p.locator('#panel-accounts').evaluate(e=>e.open),true);assert.equal(await p.locator('#prep-accounts').getAttribute('aria-current'),'page');assert.equal(await p.locator('#prep-material-library').getAttribute('aria-current'),null);
 if(width===390)await p.locator('#staff-navigation-toggle').click();
 await p.locator('[data-staff-tab=prepare]').click();assert.equal(await p.locator('#prep-accounts').getAttribute('aria-current'),null);
 assert.equal(await p.locator('#tbcl').inputValue(),'');
 assert.equal(await p.locator('#tbcl').getAttribute('required'),'');
 assert.equal(await p.locator('nav[aria-label="教師工作台導覽"]').count(),1);
 assert.equal(await p.locator('[data-staff-tab]').count(),7);
 const navFits=await p.locator('#staff-primary-nav').evaluate(nav=>{const bounds=[...nav.querySelectorAll('a')].map(e=>({rect:e.getBoundingClientRect(),fits:e.scrollWidth<=e.clientWidth+1}));return bounds.every((a,i)=>a.fits&&a.rect.height>=44&&bounds.slice(i+1).every(b=>Math.min(a.rect.right,b.rect.right)<=Math.max(a.rect.left,b.rect.left)+1||Math.min(a.rect.bottom,b.rect.bottom)<=Math.max(a.rect.top,b.rect.top)+1))});assert.ok(navFits,'nav items must not overlap at '+width);
 for(const key of ['prepare','deck','study','exam','history','tbcl','guide'])assert.equal(await p.locator('[data-staff-tab='+key+']').count(),1);
 if(width===390){const toggle=p.locator('#staff-navigation-toggle');assert.ok(await toggle.isVisible());await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.equal(await p.locator('#staff-primary-nav').isVisible(),false);await toggle.click();assert.ok(await p.locator('[data-staff-tab=history]').isVisible());}
 else assert.equal(await p.locator('#staff-navigation-toggle').isVisible(),false);
 for(const [kind,focus] of [['study','study-generate'],['exam','exam-generate']]){
  await p.locator('[data-staff-tab='+kind+']').click();
  const pane=p.locator('#'+kind);assert.equal(await pane.getAttribute('data-activity-state'),'empty');
  assert.ok(await pane.getByText('先完成教材核對',{exact:true}).isVisible());
  assert.ok(await pane.locator('#'+kind+'-prep-entry').isVisible());assert.equal(await pane.locator('#'+focus).isVisible(),false);
  assert.equal(await pane.locator('#'+kind+'-edits').isVisible(),false);
  const count=await pane.locator('button:visible, input:visible, select:visible, textarea:visible').count();assert.ok(count<=6,'too many empty-state controls: '+count);
  assert.equal(await pane.locator('.teacher-distribution-fold').evaluate(x=>x.open),false);
  await pane.locator('.teacher-activity-more summary').click();
  assert.ok(await pane.locator(kind==='study'?'#study-load-private':'#exam-review-paper').isVisible());
  await pane.locator('.teacher-activity-more summary').click();
 }
 await p.locator('[data-staff-tab=history]').click();assert.ok(await p.locator('#history').isVisible());
 await p.locator('[data-staff-tab=tbcl]').click();assert.ok(await p.locator('#staff-tbcl').isVisible());
 await p.locator('[data-staff-tab=prepare]').click();
 assert.ok(await p.getByRole('button',{name:'教材庫',exact:true}).isVisible());
 assert.ok(await p.getByRole('button',{name:'課程管理',exact:true}).isVisible());
 await p.locator('#prep-library').click();await p.getByRole('button',{name:'開啟課程',exact:true}).first().click();
 await p.waitForFunction(()=>unit.title==='既有 B1 教材'&&$('tbcl').value==='4');
 assert.equal(await p.locator('#tbcl').inputValue(),'4');
 await p.locator('[data-staff-tab=prepare]').click();await p.locator('#prep-quick').click();
 await p.waitForFunction(()=>!unit.source&&!$('source').value&&$('tbcl').value===''&&!active);
 assert.equal(await p.evaluate(()=>unit.level),'');
 await p.locator('[data-staff-tab=study]').click();assert.equal(await p.locator('#study').getAttribute('data-activity-state'),'empty');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 assert.deepEqual(errors,[]);assert.deepEqual(mutations,[]);
 console.log('PASS '+width+'px · new TBCL blank, stored B1 retained, fresh draft resets level, unique nav incl history/TBCL, responsive fold, slim empty study/exam and reachable previous features, zero writes');
 await ctx.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
