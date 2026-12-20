const {chromium}=require('playwright'), fs=require('node:fs'), assert=require('node:assert/strict')
const source='週末我想去爬山。下雨的話，我們也可以在家看電影。這一課要學習怎麼跟朋友討論週末計畫。'
const html=fs.readFileSync(process.argv[2]||require('path').join(__dirname,'../launch.html'),'utf8')
const app='https://chl-168.github.io/chinese_learning/huayu-tongtongtong/launch.html'
const teacher={id:'11111111-1111-4111-8111-111111111111',title:'週末計畫',created:'2026-01-01T10:00:00Z'}
const guidance={focus:'注意怎麼請對方做選擇。',practice:'先問同學怎麼去，再說明理由。',transfer:'下雨了，請改問新的交通方式。'}
const prompt='你想搭車還是開車去？'
const releasePath=[]
;(async()=>{
const b=await chromium.launch({executablePath:process.env.HUAYU_CHROME||undefined,args:['--no-sandbox']})
try{
 let issued=false,canSkipBlocked=false;const token='e'.repeat(64);const p=await b.newPage({viewport:{width:1024,height:767}}), errors=[]
 p.on('pageerror',e=>errors.push(e.message)); p.on('dialog',x=>x.accept());p.setDefaultTimeout(5000)
 let calls=0, failure=false; const reqBodies=[]
 await p.route('**/*',r=>r.abort())
 await p.route(app,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}))
 await p.route('https://*.supabase.co/**',async r=>{
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'}
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers})
  const path=new URL(r.request().url()).pathname, req=r.request().postDataJSON()||{}, op=path.split('huayu_launch_').pop()
  let json={}
  if(path.startsWith('/auth/'))json={access_token:'isolated'}
  else if(op==='dashboard')json={allowed:true,units:[teacher],learners:[],links:[]}
  else if(op==='history')json={classes:[{id:'class1',label:'甲班'}],work:[]}
  else if(op==='class_links')json={links:[]}
  else if(op==='snapshot_list')json=[]
  else if(op==='item_review')json={ok:true,work:[]}
  else if(op==='material_library'||op==='course_assignments')json={items:[]}
  else if(op==='reload')json={...teacher,source,sourceChecked:true,level:'A2',method:'溝通型',minutes:50,tbcl:'3',goals:['能和同伴確認週末計畫。'],slides:[{title:'你的週末計畫',questions:[{prompt}]},{title:'再練習',questions:[]}],study:[],exam:[]}
  else if(path.endsWith('/huayu-launch')&&req.mode==='draft'){
    calls++;reqBodies.push(req);
    await new Promise(r=>setTimeout(r,300));
    json={draft:{study:[{prompt: calls===1?prompt:'這個改題不應套用',hint:'交通方式',stimulus:'甲：你想開車嗎？\n乙：我想搭公車。',example:'我想搭車去。',material:failure?{}:guidance}]}}
  }else if(op==='snapshot'){releasePath.push(req);json={id:'22222222-2222-4222-8222-222222222222',kind:'study'}}
  if(op==='slide_scene_readiness'){if(!canSkipBlocked)return r.fulfill({status:404,headers,json:{}});json={partialSceneSharing:true};}
  if(op==='deck_share_manage'){
    assert.equal(r.request().headers().authorization,'Bearer isolated');
    if(req.p_action==='issue'){issued=true;calls++;assert.equal(req.p_class,'class1');json={ok:true,id:'share1',token}}
    else json={ok:true,shares:issued?[{id:'share1',token,created:'2026-12-18T02:40:00Z',persistent:true,class_label:'甲班',closed:false}]:[]};
  }
  return r.fulfill({headers,json})
 })
 const $=s=>p.locator(s)
 await p.goto(app);await $('#who').fill('teacher@example.test');await $('#pass').fill('fixture');await $('#form button').click();
 await $('#prep-library').click();await $('article').getByText('開啟課程',{exact:true}).click();

 await p.evaluate(()=>showStage('materials'));
 assert.equal(await p.locator('#source-scene-plan').count(),0,'image setup no longer gates text generation');
 await p.locator('#preview-classroom').click();
 await p.getByRole('dialog',{name:'教師預覽簡報'}).waitFor();
 assert.equal(await p.locator('.classroom-projection-live').count(),0);
 await p.locator('[data-class-next]').click();assert.match(await p.locator('[data-class-pos]').textContent(),/第 2／2 張/);
 await p.getByRole('button',{name:'關閉預覽'}).click();await p.getByRole('dialog').waitFor({state:'detached'});
 assert.equal(calls,0);
 await p.locator('#open-class-question').click();
 await p.waitForFunction(()=>document.getElementById('classroom-question-controls').textContent.includes('不會自動到期'));
 await p.locator('#classroom-question-controls select').selectOption('class1');
 await p.getByRole('button',{name:'建立班級 QR Code'}).click();
 await p.getByText('QR Code：觀看班級簡報',{exact:true}).click();
 assert.equal(await p.locator('#classroom-question-controls a').getAttribute('href'),app+'#slides='+token);
 assert.equal(calls,1);assert.deepEqual(errors,[]);
 await p.evaluate(()=>{unit.slides[0].sceneRequired=true;rememberApprovedEditor();classQuestionTeacher()});
 await p.waitForFunction(()=>document.getElementById('classroom-question-controls').textContent.includes('暫不建立新連結'));
 assert.equal(await p.getByRole('button',{name:'建立班級 QR Code'}).isDisabled(),true);
 assert.equal(calls,1);
 canSkipBlocked=true;
 await p.evaluate(()=>classQuestionTeacher());
 await p.waitForFunction(()=>document.getElementById('classroom-question-controls').textContent.includes('其他頁可正常分享'));
 await p.locator('#classroom-question-controls select').selectOption('class1');
 assert.equal(await p.getByRole('button',{name:'建立班級 QR Code'}).isEnabled(),true);
 console.log('PASS read-only preview, navigation, no live interaction UI, persistent class QR, scene readiness handshake');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
