/* Actual released public B1 item bank, fixture-only routes; no student records or microphone permission on real origin. */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),site='https://assessment-experience.test/',lesson=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json')));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
  for(const viewport of [{width:1440,height:900},{width:820,height:1180},{width:390,height:844}]){
   const page=await browser.newPage({viewport}),errs=[],remote=[],writes=[];
   page.on('pageerror',e=>errs.push(e.message));page.setDefaultTimeout(20000);
   await page.route('**/*',async r=>{
    const u=new URL(r.request().url());if(u.origin!==new URL(site).origin){remote.push(u.origin);return r.abort();}
    if(r.request().method()!=='GET'){writes.push(u.pathname);return r.abort();}
    const f=path.join(root,decodeURIComponent(u.pathname.slice(1)));
    if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404});
    return r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||'application/octet-stream'});
   });
   await page.goto(site+'launch.html#guest-demo');await page.locator('#public-b1-exam').click();await page.locator('#begin').click();
   const frameHeights=[],overflows=[];let counts={reading:0,listening:0,speaking:0,compact:0,recorded:0};
   for(let i=0;i<lesson.exam.length;i++){
    const q=lesson.exam[i];counts[q.type]++;
    await page.locator('#assessment-frame').waitFor();assert.equal(await page.locator('#back').count(),0);
    assert.equal(await page.locator('#assessment-frame>.step').innerText(),(i+1)+'／'+lesson.exam.length);
    if(q.type==='reading'){
     const order=await page.evaluate(()=>{const x=document.querySelector('#assessment-stimulus'),h=document.querySelector('#assessment-question'),f=document.querySelector('.assessment-choices');return {order:!!(x.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(h.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING),stimulus:getComputedStyle(x).fontSize,question:getComputedStyle(h).fontSize}});
     assert(order.order);assert(parseFloat(order.stimulus)>=17&&parseFloat(order.question)>=18);
    }
    if(q.type==='listening'){
     assert(await page.locator('#assessment-answer-phase').isHidden());
     assert(await page.locator('#go').isDisabled());assert.equal(await page.getByText('本題音檔可能使用 AI 合成語音。',{exact:true}).count(),0);
     assert(!await page.locator('#assessment-scroll').innerText().then(x=>x.includes(q.stimulus)));
     await page.locator('#listen').evaluate(a=>{a.playbackRate=4;window.audioEnded=[];a.addEventListener('ended',()=>window.audioEnded.push(performance.now()))});
     await page.locator('#play-listen').click();try{await page.waitForFunction(()=>document.querySelector('#listen')?.currentTime>0,{},{timeout:8000});}catch(e){console.error('audio-state',await page.evaluate(()=>{const a=document.querySelector('#listen');return {count:document.querySelector('#play-count')?.textContent,src:a?.src?.slice(0,40),currentTime:a?.currentTime,error:a?.error?.message,ready:a?.readyState,paused:a?.paused,duration:a?.duration,btn:document.querySelector('#play-listen')?.disabled}}));throw e;}
     await page.locator('#assessment-answer-phase').waitFor({state:'visible',timeout:50000});const ends=await page.evaluate(()=>window.audioEnded);assert.equal(ends.length,2);assert(ends[1]-ends[0]>=4900);
     assert(await page.locator('#go').isEnabled());
    }
    if(q.type==='speaking'){
     if(viewport.width===1440&&i===18){
      await page.locator('#record').click();await page.locator('#record[data-recording=true]').waitFor();assert.equal(await page.locator('#record').evaluate(x=>getComputedStyle(x).backgroundColor),'rgb(186, 37, 41)');
      assert(await page.locator('#stop').isEnabled());await page.waitForTimeout(1300);await page.locator('#stop').click();await page.locator('#playback').waitFor();
      assert(await page.locator('#record[data-recording=false]').count());counts.recorded++;
     }else{
      const a=Object.values(lesson.assets).find(x=>x.mime==='audio/mpeg');await page.locator('#voice-file').setInputFiles(path.join(root,'data/guest-b1',a.path));
     }
     await page.locator('#voice-confirm').waitFor();await page.waitForFunction(()=>!document.querySelector('#voice-confirm').disabled);await page.locator('#voice-confirm').check();
    }else{
     assert.deepEqual(await page.locator('.exam-option-text').allTextContents(),q.options);const compact=await page.locator('.assessment-choices').getAttribute('data-compact');
     if(compact==='true'){const grid=await page.locator('.assessment-choices').evaluate(x=>({cols:getComputedStyle(x).gridTemplateColumns,rects:[...x.querySelectorAll('.option')].map(v=>{const a=v.getBoundingClientRect();return [a.left,a.top,a.width,a.height]})}));assert(grid.rects.length>=3&&Math.abs(grid.rects[0][1]-grid.rects[1][1])<2&&grid.rects[2][1]>grid.rects[0][1]&&grid.rects[1][0]>grid.rects[0][0],JSON.stringify(grid));counts.compact++;}
     await page.locator('[name=choice]').nth(q.answer).check();
    }
    if(viewport.width===1440&&[0,9,18].includes(i)&&process.env.HUAYU_EXAM_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.HUAYU_EXAM_SCREENSHOT_DIR,'assessment-'+q.type+'.png')});
    const layout=await page.evaluate(()=>{const f=document.querySelector('#assessment-frame').getBoundingClientRect(),a=document.querySelector('#assessment-scroll'),b=document.querySelector('#assessment-controls').getBoundingClientRect();return {h:Math.round(f.height),outer:document.documentElement.scrollHeight-innerHeight,wide:document.documentElement.scrollWidth-innerWidth,footer:b.bottom-innerHeight,inner:a.scrollHeight-a.clientHeight}});
    assert(layout.outer<=1&&layout.wide<=1&&layout.footer<=1,JSON.stringify({i,viewport,layout}));frameHeights.push(layout.h);if(layout.inner>2)overflows.push(i+1);
    assert.equal(await page.getByText('本次操作已結束，請查看畫面中的結果。',{exact:true}).isVisible(),false);
    await page.locator('#go').click();
   }
   assert(Math.max(...frameHeights)-Math.min(...frameHeights)<=3,JSON.stringify(frameHeights));
   await page.locator('#exam-submit').click();await page.locator('#exam-finished-screen').waitFor();
   assert.equal(await page.locator('#h').innerText(),'結束考試，請查看評量結果');assert.equal(await page.locator('.exam-answer-receipt').count(),0);
   await page.locator('#exam-view-result').click();await page.getByText(/閱讀／聽力：答對 18／18/).waitFor();
   assert.equal(await page.locator('.exam-answer-receipt li[data-result=correct]').count(),18);assert.equal(await page.locator('.exam-answer-receipt li').count(),18);assert.equal(await page.locator('.exam-answer-reason').count(),18);assert.deepEqual(await page.locator('.exam-answer-reason').allTextContents(),lesson.exam.filter(q=>q.type!=='speaking').map(q=>'解析：'+q.reason));assert.equal(await page.getByText('教師評分',{exact:true}).count(),0);
   assert.deepEqual(remote,[]);assert.deepEqual(writes,[]);assert.deepEqual(errs,[]);
   console.log('PASS actual public assessment '+viewport.width+'px',JSON.stringify({counts,frameHeights,overflows,objective:'18/18',remote,writes}));await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
