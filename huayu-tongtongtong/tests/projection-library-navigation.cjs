const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),site='https://projection-library.test/',lesson=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json'))),id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0'),mat=id(10),version=id(20);
const source=lesson.reader.lines.map(x=>x.zh).join('\n'),picture=lesson.slides.find(s=>s.imageId),asset=lesson.assets[picture.imageId];
const img='data:'+asset.mime+';base64,'+fs.readFileSync(path.join(root,'data/guest-b1',asset.path)).toString('base64');
const first={...picture,image:img};delete first.imageId;
const second={...lesson.slides.find(s=>!s.imageId&&!s.image),title:'無圖測試頁'};
const course={title:'現代社會與科技｜教師隔離驗收',source,sourceChecked:true,tbcl:'4',level:'B1',method:'溝通型',minutes:50,goals:lesson.goals,goal:lesson.goals[0],slides:[first,second],study:[],exam:[]};
(async()=>{const b=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const p=await b.newPage({viewport}),errors=[],writes=[],reads=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(15000);
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new Error('fixture: native fullscreen refused'));Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:true});});
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
  await p.route('**/*',async r=>{if(await require('./fixture-site-assets.cjs').serveSiteAssets(r,site))return;const q=r.request(),u=new URL(q.url());if(u.origin===new URL(site).origin){const f=path.join(root,decodeURIComponent(u.pathname.slice(1)));return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({body:fs.readFileSync(f),contentType:u.pathname.endsWith('.html')?'text/html':u.pathname.endsWith('.js')?'application/javascript':u.pathname.endsWith('.css')?'text/css':'application/octet-stream'}):r.fulfill({status:404});}
   if(!u.hostname.endsWith('.supabase.co')){writes.push(q.url());return r.abort();}if(q.method()==='OPTIONS')return r.fulfill({status:204,headers});
   const op=u.pathname.split('/').pop().replace('huayu_launch_',''),a=q.postDataJSON()||{};let json={ok:true,items:[]};
   if(op==='token')json={access_token:'fixture',user:{id:id(99)}};
   else if(op==='dashboard')json={allowed:true,units:[{id:version,title:course.title}],links:[],learners:[],work:[]};
   else if(op==='history')json={classes:[],assignments:[],work:[]};
   else if(op==='material_library'&&a.p_action==='list')json={items:[{id:mat,title:'現代社會與科技'}]};
   else if(op==='material_readiness')json=[{id:version,groupKey:mat,scope:'unit',title:course.title,level:'B1',slides:2,study:0,exam:0}];
   else if(op==='reload'){assert.equal(a.p_unit,version);reads.push(a.p_unit);json=course;}
   else if(op==='snapshot_list'||op==='material_packages')json=[];
   else if(op==='class_links')json={links:[]};
   else if(['save','snapshot','class_publish'].includes(op)||['save','create','publish','discard','submit'].includes(a.p_action)){writes.push([op,a]);return r.abort();}
   return r.fulfill({headers,json});
  });
  await p.goto(site+'launch.html');await p.locator('#who').fill('teacher@example.test');await p.locator('#pass').fill('fixture');await p.locator('#form button').click();await p.locator('#prep-steps').waitFor();
  const library=async()=>{await p.locator('#prep-material-library').click();await p.getByRole('button',{name:'立即投影'}).waitFor({state:'visible'});const w=await p.locator('.staff-main').evaluate(e=>e.getBoundingClientRect().width);assert(w>=viewport.width*(viewport.width>1000?.60:.65),JSON.stringify({viewport,w}));assert(!await p.locator('body').evaluate(e=>e.classList.contains('slide-presenting')||e.classList.contains('slide-deck-active')));};
  await library();await p.getByRole('button',{name:'立即投影'}).click();const presenter=p.locator('#classroom-presenter');await presenter.waitFor();
  const zoom=(host)=>host.locator('.classroom-image-zoom-dialog[open]'),photo=presenter.locator('.classroom-slide .deck-scene img');await photo.waitFor();await photo.evaluate(x=>x.decode());
  const before=await presenter.locator('[data-class-pos]').textContent();await photo.click();await zoom(presenter).waitFor();assert.equal(await zoom(presenter).locator('img').evaluate(x=>x.currentSrc||x.src),img);await zoom(presenter).locator('[data-class-image-zoom-close]').click();await zoom(presenter).waitFor({state:'detached'});assert.equal(await presenter.locator('[data-class-pos]').textContent(),before);
  await presenter.locator('[data-class-full]').click();assert(await presenter.locator('.classroom-shell').evaluate(x=>x.classList.contains('classroom-clean-projection')));await photo.click();await zoom(presenter).waitFor();await zoom(presenter).locator('[data-class-image-zoom-close]').click();await presenter.locator('[data-class-close]').click();await presenter.waitFor({state:'detached'});
  const inline=p.locator('#deck .deck-scene img');await inline.waitFor();await inline.evaluate(x=>x.decode());await inline.click();await zoom(p).waitFor();await zoom(p).locator('[data-class-image-zoom-close]').click();await zoom(p).waitFor({state:'detached'});assert.equal(await p.evaluate(()=>deckIndex),0);
  await p.locator('#slide-present-toggle').click();await presenter.waitFor();assert(await presenter.locator('.classroom-shell').evaluate(x=>x.classList.contains('classroom-clean-projection')));assert(!await p.locator('body').evaluate(x=>x.classList.contains('slide-presenting')));
  // Browser back from material projection closes the active surface and restores library width.
  await p.evaluate(()=>history.back());await presenter.waitFor({state:'detached'});await p.getByRole('button',{name:'立即投影'}).waitFor({state:'visible'});
  const layout=await p.locator('.staff-main').evaluate(e=>({width:e.getBoundingClientRect().width,rail:getComputedStyle(document.querySelector('.staff-rail')).display}));assert(layout.width>=viewport.width*(viewport.width>1000?.60:.65),JSON.stringify(layout));assert(!await p.locator('body').evaluate(e=>e.classList.contains('slide-presenting')||e.classList.contains('slide-deck-active')));
  assert.deepEqual(reads,[version]);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);console.log('PASS '+viewport.width+'px teacher material readiness actual projection, original image direct click, clean rejected fullscreen, editor zoom and browser-back library width '+layout.width+' with no writes.');await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
