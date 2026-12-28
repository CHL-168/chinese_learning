/* Actual released public B1 item bank, fixture-only routes; no student records or microphone permission on real origin. */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),site='https://assessment-experience.test/',lesson=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json')));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
  const viewports=[{width:1440,height:900},{width:820,height:1180},{width:390,height:844}];
  const picked=process.env.HUAYU_EXAM_VIEWPORT;const variants=picked?viewports.filter(v=>v.width===Number(picked)):viewports;assert(variants.length,'unrecognized viewport');
  for(const viewport of variants){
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
   const frameHeights=[],overflows=[];const selected=[];let counts={reading:0,listening:0,speaking:0,compact:0,recorded:0};
   for(let i=0;i<lesson.exam.length;i++){
    const q=lesson.exam[i];counts[q.type]++;
    await page.locator('#assessment-frame').waitFor();assert.equal(await page.locator('#back').count(),0);
    assert.equal(await page.locator('#assessment-frame>.step').innerText(),(i+1)+'／'+lesson.exam.length);
    assert.equal(await page.locator('.exam-answer-receipt,.guest-exam-score').count(),0,'no answers or score during assessment');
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
     assert(await page.locator('#go').isDisabled());assert(await page.locator('#voice-confirm').isDisabled());
     assert.match(await page.locator('#assessment-scroll').innerText(),/錄音最長 60 秒/);
     if(i===19){await page.locator('#voice-file').setInputFiles({name:'empty.webm',mimeType:'audio/webm',buffer:Buffer.alloc(0)});await page.waitForFunction(()=>!mediaPromise&&!busy);assert(await page.locator('#voice-confirm').isDisabled());assert(await page.locator('#go').isDisabled());}
     if(viewport.width===1440&&i===18){
      await page.locator('#record').click();await page.locator('#record[data-recording=true]').waitFor();assert.equal(await page.locator('#record').evaluate(x=>getComputedStyle(x).backgroundColor),'rgb(186, 37, 41)');
      assert(await page.locator('#stop').isEnabled());
      if(process.env.HUAYU_R98_FULL_RECORD){
       const started=Date.now();await page.waitForTimeout(24000);
       assert.equal(await page.locator('#record').getAttribute('data-recording'),'true','supports recording beyond 23 seconds');
       await page.locator('#playback').waitFor({timeout:50000});
       assert(Date.now()-started>=59000,'automatic stop at 60s rather than 23s');
       const clip=await page.locator('#playback').getAttribute('src');assert(clip.length<=460040&&clip.length>100000,'long recorded clip within backend-compatible size');
      }else{await page.waitForTimeout(1300);await page.locator('#stop').click();await page.locator('#playback').waitFor();}

      assert(await page.locator('#record[data-recording=false]').count());counts.recorded++;
      // A zero position at the start is normal; prove the captured clip
      // actually advances before confirming rather than trusting metadata.
      await page.locator('#playback').evaluate(async a=>{await a.play()});
      await page.waitForFunction(()=>document.querySelector('#playback')?.currentTime>0.05);
      await page.locator('#playback').evaluate(a=>a.pause());
     }else{
      const a=Object.values(lesson.assets).find(x=>x.mime==='audio/mpeg');await page.locator('#voice-file').setInputFiles(path.join(root,'data/guest-b1',a.path));
     }
     await page.locator('#voice-confirm').waitFor();await page.waitForFunction(()=>!document.querySelector('#voice-confirm').disabled);
     assert(!(await page.locator('#voice-confirm').isChecked()));assert(await page.locator('#go').isDisabled());
     assert.match(await page.locator('#exam-voice-confirm-note').innerText(),/尚未確認錄音/);
     assert.match(await page.locator('#exam-voice-help').innerText(),/勾選/);
     if(i===19&&process.env.HUAYU_EXAM_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.HUAYU_EXAM_SCREENSHOT_DIR,'oral-unconfirmed-'+viewport.width+'.png')});
     await page.locator('#voice-confirm').check();assert(await page.locator('#go').isEnabled());
     if(i===19){await page.locator('#voice-confirm').uncheck();assert(await page.locator('#go').isDisabled());await page.locator('#voice-confirm').check();}

    }else{
     assert.deepEqual(await page.locator('.exam-option-text').allTextContents(),q.options);const compact=await page.locator('.assessment-choices').getAttribute('data-compact');
     if(compact==='true'){const grid=await page.locator('.assessment-choices').evaluate(x=>({cols:getComputedStyle(x).gridTemplateColumns,rects:[...x.querySelectorAll('.option')].map(v=>{const a=v.getBoundingClientRect();return [a.left,a.top,a.width,a.height]})}));assert(grid.rects.length>=3&&Math.abs(grid.rects[0][1]-grid.rects[1][1])<2&&grid.rects[2][1]>grid.rects[0][1]&&grid.rects[1][0]>grid.rects[0][0],JSON.stringify(grid));counts.compact++;}
     // All correct on desktop; a mixed objective score on tablet/phone.
     const choice=viewport.width===1440||![0,9,10].includes(i)?q.answer:(q.answer+1)%q.options.length;
     selected[i]=choice;await page.locator('[name=choice]').nth(choice).check();
    }
    if(viewport.width===1440&&[0,9,18].includes(i)&&process.env.HUAYU_EXAM_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.HUAYU_EXAM_SCREENSHOT_DIR,'assessment-'+q.type+'.png')});
    const layout=await page.evaluate(()=>{const f=document.querySelector('#assessment-frame').getBoundingClientRect(),a=document.querySelector('#assessment-scroll'),b=document.querySelector('#assessment-controls').getBoundingClientRect();return {h:Math.round(f.height),outer:document.documentElement.scrollHeight-innerHeight,wide:document.documentElement.scrollWidth-innerWidth,footer:b.bottom-innerHeight,inner:a.scrollHeight-a.clientHeight}});
    assert(layout.outer<=1&&layout.wide<=1&&layout.footer<=1,JSON.stringify({i,viewport,layout}));frameHeights.push(layout.h);if(layout.inner>2)overflows.push(i+1);
    assert.equal(await page.getByText('本次操作已結束，請查看畫面中的結果。',{exact:true}).isVisible(),false);
    await page.locator('#go').click();
   }
   assert(Math.max(...frameHeights)-Math.min(...frameHeights)<=3,JSON.stringify(frameHeights));
   assert.equal(await page.locator('.guest-exam-score,.exam-answer-receipt').count(),0,'review screen still hides score and answer key');
   const submitCopy=['本次只供示範，不會上傳作答或錄音。','your answers and recordings will not be uploaded.','câu trả lời và bản ghi âm sẽ không được tải lên.','jawaban dan rekaman tidak akan diunggah.','解答と録音はアップロードされません。'];
   for(const [n,lang] of ['zh-Hant','en','vi','id','ja'].entries()){await page.locator('#aom-interface-language').selectOption(lang);assert.ok((await page.locator('[data-ui-key=guestSubmitNotice]').textContent()).includes(submitCopy[n]));assert.equal(await page.locator('[data-ui-key=uiInstruction2]').count(),0);}
   await page.locator('#aom-interface-language').selectOption('zh-Hant');
   await page.locator('#exam-submit').click();await page.locator('#exam-finished-screen').waitFor();
   assert.equal(await page.locator('#h').innerText(),'結束考試，請查看評量結果');assert.equal(await page.locator('.exam-answer-receipt').count(),0);
   const total=viewport.width===1440?18:15,reading=viewport.width===1440?9:8,listening=viewport.width===1440?9:7;
   async function scoreCheck(){
    assert.equal(await page.locator('.exam-score-total').innerText(),'閱讀／聽力：答對 '+total+'／18 題');
    assert.equal(await page.locator('[data-score-kind=reading]').innerText(),reading+'／9 題');
    assert.equal(await page.locator('[data-score-kind=listening]').innerText(),listening+'／9 題');
    assert.equal(await page.locator('[data-score-kind=speaking]').innerText(),'2 題未評分');
    const bounds=await page.evaluate(()=>({outer:document.documentElement.scrollHeight-innerHeight,wide:document.documentElement.scrollWidth-innerWidth,score:document.querySelector('.guest-exam-score').getBoundingClientRect().toJSON(),scroll:document.querySelector('#assessment-scroll').getBoundingClientRect().toJSON()}));
    assert(bounds.outer<=1&&bounds.wide<=1&&bounds.score.left>=bounds.scroll.left-1&&bounds.score.right<=bounds.scroll.right+1,JSON.stringify(bounds));
   }
   await scoreCheck();
   if(process.env.HUAYU_EXAM_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.HUAYU_EXAM_SCREENSHOT_DIR,'result-finished-'+viewport.width+'.png')});
   await page.locator('#exam-view-result').click();await page.locator('.exam-answer-receipt').waitFor();await scoreCheck();
   assert.equal(await page.locator('.exam-answer-receipt li[data-result=correct]').count(),total);assert.equal(await page.locator('.exam-answer-receipt li[data-result=incorrect]').count(),18-total);
   assert.equal(await page.locator('.exam-answer-receipt li').count(),18);assert.equal(await page.locator('.exam-answer-reason').count(),18);
   assert.deepEqual(await page.locator('.exam-answer-reason').allTextContents(),lesson.exam.filter(q=>q.type!=='speaking').map(q=>'解析：'+q.reason));
   const receipts=await page.locator('.exam-answer-receipt li').allTextContents();
   for(let i=0;i<18;i++){const q=lesson.exam[i];const row=page.locator('.exam-answer-receipt li').nth(i);assert.equal(await row.locator('h3').innerText(),q.prompt);assert.equal(await row.locator('.exam-receipt-stem').innerText(),q.stimulus);assert.deepEqual(await row.locator('.exam-receipt-options p').allTextContents(),q.options.map((v,k)=>String.fromCharCode(65+k)+'．'+v));assert(receipts[i].includes('我的答案：'+String.fromCharCode(65+selected[i])+'．'+q.options[selected[i]]));assert(receipts[i].includes('正確答案：'+String.fromCharCode(65+q.answer)+'．'+q.options[q.answer]));}
   assert.equal(await page.getByText('教師評分',{exact:true}).count(),0);
   assert.equal(await page.locator('#student-item-feedback h3').count(),2);
   for(const q of lesson.exam.slice(18))assert.equal(await page.locator('#student-item-feedback').getByText(q.prompt,{exact:true}).count(),1);
   assert.equal(await page.locator('#student-item-feedback audio').count(),2);assert.equal(await page.locator('#check-feedback').count(),0);
   if(process.env.HUAYU_EXAM_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.HUAYU_EXAM_SCREENSHOT_DIR,'result-detail-'+viewport.width+'.png')});
   assert.deepEqual(remote,[]);assert.deepEqual(writes,[]);assert.deepEqual(errs,[]);
   console.log('PASS actual public assessment '+viewport.width+'px',JSON.stringify({counts,frameHeights,overflows,objective:total+'/18',reading,listening,oral:'未評分',remote,writes}));await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
