const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),site='https://classroom-dec26.test/',lesson=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json'),'utf8'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.svg':'image/svg+xml'};
const chrome=process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
async function run(browser,size){
 const p=await browser.newPage({viewport:size}),errors=[],remote=[],posts=[];
 p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.origin!==new URL(site).origin){remote.push(u.origin);return r.abort();}if(req.method()!=='GET'){posts.push(u.pathname);return r.abort();}const f=path.join(root,decodeURIComponent(u.pathname.slice(1)));if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});return r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||'application/octet-stream'});});
 await p.goto(site+'launch.html#guest-demo');await p.locator('#public-b1-deck').waitFor();assert.equal(await p.getByText('本示範的暖身教室對照圖為公開版本重新繪製。',{exact:false}).count(),0);
 await p.locator('#public-b1-deck').click();const d=p.locator('#classroom-presenter');await d.waitFor();assert.equal(await d.getAttribute('aria-label'),'課堂簡報');assert.equal(await d.locator('[data-class-prev]').innerText(),'上頁');assert.equal(await d.locator('[data-class-next]').innerText(),'下頁');
 assert.equal(await d.locator('.classroom-slide nav,.classroom-slide .slide-guide,.classroom-slide .classroom-projection-live').count(),0);
 await d.locator('[data-class-full]').click();await p.waitForFunction(()=>document.querySelector('.classroom-shell').classList.contains('classroom-clean-projection'));assert.equal(await d.locator('#classroom-teacher-tools').isVisible(),false);
 await d.locator('[data-class-full]').click();await p.waitForFunction(()=>!document.querySelector('.classroom-shell').classList.contains('classroom-clean-projection'));
 // Hierarchical teacher navigation, not the old preassigned lesson sessions.
 const module=d.locator('[data-class-module]'),group=d.locator('[data-class-group]'),phase=d.locator('[data-class-phase]'),jump=d.locator('[data-class-jump]');
 assert.equal(await module.locator('option[value=lex]').count(),1);
 assert.equal(await module.locator('option[value=form]').count(),1);
 assert.equal(await module.locator('option[value=text]').count(),1);
 assert.equal(await module.locator('option[value=dialog]').count(),lesson.slides.some(s=>s.lessonTiming?.phaseId==='ppp-dialog')?1:0);
 assert.equal(await module.locator('option[value=cando]').count(),lesson.slides.some(s=>s.lessonTiming?.phaseId==='ppp-cando')?1:0);
 if(lesson.slides.some(s=>s.lessonTiming?.extensionDialogue)){await module.selectOption('dialog');assert.equal(await module.inputValue(),'dialog');assert.match(await d.locator('[data-dialogue-origin=extension]').innerText(),/非教材原文/);}
 assert(!/第 [123] 堂課/.test(await jump.innerHTML()));
 if(lesson.slides.some(s=>s.vocabularyOverview)){await module.selectOption('lex');const overviewIndex=lesson.slides.findIndex(s=>s.vocabularyOverview);await jump.selectOption(String(overviewIndex));const cards=d.locator('[data-class-overview-group]');assert.equal(await cards.count(),lesson.slides[overviewIndex].vocabularyOverview.length);await cards.first().click();assert.equal(await phase.inputValue(),'1');}
 await module.selectOption('form');await phase.selectOption('2');
 assert.match(await d.locator('[data-class-location]').textContent(),/結構.*P2 練習/);
 const recovered=Number(await jump.inputValue());assert(recovered>=0);
 await d.locator('[data-class-next]').click();assert.equal(Number(await jump.inputValue()),recovered+1);
 await d.locator('[data-class-prev]').click();assert.equal(Number(await jump.inputValue()),recovered);
 // Actual first construction P2 (B1 page 36). The original regression: a
 // glossary-linked 不論 had 1.08 line height; unlinked 總是 inherited 1.65.
 const anchorIndex=lesson.slides.findIndex(s=>s.lessonTiming?.phaseId==='ppp-form'&&s.lessonTiming?.pppStage==='P2'&&s.questions?.some(q=>q.prompt.includes('不論')&&q.prompt.includes('總是')));
 assert(anchorIndex>=0);await jump.selectOption(String(anchorIndex));await d.locator('.classroom-slide .cx-fixed:visible').first().waitFor();
 const markers=d.locator('.classroom-slide .cx-fixed:visible'),markerMetrics=()=>markers.evaluateAll(es=>es.map(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect(),parent=e.closest('.classroom-slide')?.getBoundingClientRect();return {word:e.textContent,font:c.fontSize,weight:c.fontWeight,line:c.lineHeight,pad:[c.paddingTop,c.paddingBottom,c.paddingLeft,c.paddingRight],height:r.height,width:r.width,x:r.x-parent.x,y:r.y-parent.y};}));
 const beforeAnchors=await markerMetrics();assert.equal(beforeAnchors.length,2);assert.equal(beforeAnchors[0].word,'不論');assert.equal(beforeAnchors[1].word,'總是');
 const styleKey=x=>JSON.stringify([x.font,x.weight,x.line,x.pad,x.height]);assert.equal(styleKey(beforeAnchors[0]),styleKey(beforeAnchors[1]));assert.equal(beforeAnchors[0].width,beforeAnchors[1].width);const rowGap=Math.abs(beforeAnchors[0].y-beforeAnchors[1].y);assert(rowGap<0.5||rowGap>=beforeAnchors[0].height-0.5,'Equal-size structural markers should align within a row or wrap onto a non-overlapping next line');
 assert.equal(await d.locator('.slide-guide').count(),0);assert.equal(await d.locator('.classroom-slide [data-slide-keyword],.classroom-slide [data-aid]').count(),0);
 for(const control of await d.locator('[data-class-answer]').all())await control.click();
 assert((await markerMetrics()).every(x=>styleKey(x)===styleKey(beforeAnchors[0])));
 const img=d.locator('.classroom-slide .deck-scene img:not([hidden])');await img.waitFor();const zoom=d.locator('[data-class-image-zoom]');await zoom.waitFor();
 const answersCount=await d.locator('[data-answer-content]:visible').count(),posBefore=await jump.inputValue(),originalImage=await img.evaluate(e=>({src:e.currentSrc||e.src,width:e.naturalWidth,height:e.naturalHeight}));
 await zoom.focus();await p.keyboard.press('Enter');const zoomDialog=d.locator('.classroom-image-zoom-dialog[open]');await zoomDialog.waitFor();
 await zoomDialog.locator('img').evaluate(e=>e.decode());const enlarged=await zoomDialog.locator('img').evaluate(e=>({src:e.currentSrc||e.src,width:e.naturalWidth,height:e.naturalHeight,fit:getComputedStyle(e).objectFit}));
 assert.deepEqual(enlarged,{...originalImage,fit:'contain'});await p.keyboard.press('ArrowRight');assert.equal(await jump.inputValue(),posBefore);
 if(process.env.HUAYU_PROSE_SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.HUAYU_PROSE_SCREENSHOT_DIR,'zoom-'+size.width+'.png')});
 await p.keyboard.press('Escape');await zoomDialog.waitFor({state:'detached'});assert.equal(await jump.inputValue(),posBefore);assert.equal(await d.locator('[data-answer-content]:visible').count(),answersCount);assert(await zoom.evaluate(e=>e===document.activeElement));
 await d.locator('[data-class-full]').click();await img.click();await zoomDialog.waitFor();await zoomDialog.locator('[data-class-image-zoom-close]').click();await zoomDialog.waitFor({state:'detached'});assert.equal(await jump.inputValue(),posBefore);assert.equal(await d.locator('[data-answer-content]:visible').count(),answersCount);await d.locator('[data-class-full]').click();
 for(const control of await d.locator('[data-class-answer]').all())if(await control.getAttribute('aria-expanded')==='true')await control.click();
 // Cover the no-picture case explicitly: no inert magnifier may be present.
 const blankIndex=lesson.slides.findIndex(s=>!s.imageId&&!s.image);await jump.selectOption(String(blankIndex));assert.equal(await d.locator('[data-class-image-zoom]').count(),0);
 console.log('anchor and zoom',size.width,JSON.stringify({height:beforeAnchors[0].height,font:beforeAnchors[0].font,weight:beforeAnchors[0].weight,answers:answersCount,source:originalImage.width+'x'+originalImage.height}));

 // All original source lines are visible together, with four original paragraphs
 // in the actual B1 lesson, no synthetic dialogue or partial excerpts.
 await d.locator('[data-class-material]').click();const material=d.locator('.classroom-material-dialog[open]');await material.waitFor();
 const materialLines=await material.locator('.classroom-original-paragraph [data-original-sentence]').evaluateAll(es=>es.map(el=>el.textContent));
 assert.deepEqual(materialLines,lesson.reader.lines.map(l=>(l.sp?l.sp+'：':'')+l.zh));
 assert.equal(await material.locator('.classroom-material-words li').count(),lesson.reader.vocab.length);
 assert.equal(await material.locator('.classroom-original-paragraph').count(),4);
 assert(await material.getByText('教材原例句',{exact:true}).count()>0);
 assert(await material.getByText('教材原活動',{exact:true}).count()>0);
 for(const paragraph of await material.locator('p.classroom-original-paragraph').all()){
  const info=await paragraph.evaluate(e=>({indent:parseFloat(getComputedStyle(e).textIndent),font:parseFloat(getComputedStyle(e).fontSize),children:[...e.children].map(el=>({style:getComputedStyle(el).display,indent:parseFloat(getComputedStyle(el).textIndent)}))}));
  assert.equal(info.indent,info.font*2);assert(info.children.every(x=>x.style==='inline'&&x.indent===0));
 }
 if(process.env.HUAYU_PROSE_SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.HUAYU_PROSE_SCREENSHOT_DIR,'material-'+size.width+'.png')});
 await material.locator('[data-class-material-close]').click();await material.waitFor({state:'detached'});
 // Verify visual prose geometry, not just a count of paragraphs. The original
 // regression inherited the paragraph's text-indent into each inline-block
 // recognized word, and a block-level sentence span forced line breaks.
 const articleIndex=lesson.slides.findIndex(s=>s.lessonTiming?.phaseId==='ppp-text'&&s.paragraphs?.length);
 assert(articleIndex>=0);await jump.selectOption(String(articleIndex));
 const article=d.locator('.classroom-projected-original');await article.waitFor();
 const expectedParagraphs=lesson.slides[articleIndex].paragraphs.map(group=>group.map(i=>lesson.slides[articleIndex].lines[i].zh));
 const actualParagraphs=await article.locator('.classroom-projected-paragraph').evaluateAll(es=>es.map(e=>[...e.querySelectorAll('[data-source-sentence]')].map(x=>x.innerText)));
 assert.deepEqual(actualParagraphs,expectedParagraphs);
 const proseGeometry=await article.evaluate(el=>{
  const inspect=(s,v)=>[...el.querySelectorAll(s)].map(e=>v(e));
  const wordGaps=inspect('.classroom-aid-token',e=>{const word=e.querySelector('.classroom-aid-word');return word?e.getBoundingClientRect().width-word.getBoundingClientRect().width:0});
  let sameLineBoundaries=0,maxBoundaryGap=0;
  const endpoint=(node,end)=>{const walk=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);const items=[];while(walk.nextNode()){const n=walk.currentNode;if(n.parentElement?.closest('[hidden],[data-aid]')||!n.textContent)continue;items.push(n);}const n=end?items.at(-1):items[0];if(!n)return null;const r=document.createRange();r.setStart(n,end?n.length-1:0);r.setEnd(n,end?n.length:1);return r.getBoundingClientRect();};
  for(const group of el.querySelectorAll('.classroom-projected-paragraph')){const sentences=[...group.querySelectorAll('[data-source-sentence]')];for(let i=1;i<sentences.length;i++){const a=endpoint(sentences[i-1],true),b=endpoint(sentences[i],false);if(a&&b&&Math.abs(a.top-b.top)<3){sameLineBoundaries++;maxBoundaryGap=Math.max(maxBoundaryGap,b.left-a.right);}}}
  return {paragraphs:inspect('.classroom-projected-paragraph',e=>({indent:parseFloat(getComputedStyle(e).textIndent),font:parseFloat(getComputedStyle(e).fontSize),align:getComputedStyle(e).textAlign})),sentenceSpans:inspect('[data-source-sentence],.classroom-aid-zh',e=>({display:getComputedStyle(e).display,indent:parseFloat(getComputedStyle(e).textIndent)})),wordIndent:inspect('.classroom-aid-token',e=>parseFloat(getComputedStyle(e).textIndent)),maxTokenExtraWidth:Math.max(0,...wordGaps),sameLineBoundaries,maxBoundaryGap};
 });
 assert(proseGeometry.paragraphs.every(x=>x.align==='left'&&Math.abs(x.indent-2*x.font)<.3));
 assert(proseGeometry.sentenceSpans.every(x=>x.display==='inline'&&x.indent===0));
 assert(proseGeometry.wordIndent.every(x=>x===0));assert(proseGeometry.maxTokenExtraWidth<1.5,JSON.stringify(proseGeometry));
 assert(proseGeometry.sameLineBoundaries>0);assert(proseGeometry.maxBoundaryGap<2,JSON.stringify(proseGeometry));
 if(process.env.HUAYU_PROSE_SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.HUAYU_PROSE_SCREENSHOT_DIR,'article-'+size.width+'.png')});
 assert.equal(await d.locator('.slide-guide').count(),0);assert.equal(await article.locator('[data-aid],[data-slide-keyword]').count(),0);
 const targets=await article.locator('[data-source-target]').evaluateAll(es=>es.map(e=>e.textContent));assert(targets.includes('教學')&&targets.includes('影片')&&!targets.includes('教學影片'));assert(targets.includes('科技')&&targets.includes('不論')&&targets.includes('都'));
 const allowed=new Set(lesson.reader.vocab.map(v=>v.w));assert(await article.locator('[data-source-target]:not([data-source-structure])').evaluateAll((es,words)=>es.every(e=>words.includes(e.textContent)),[...allowed]));
 if(lesson.slides[articleIndex].discourseMap){
  const partial=await p.evaluate(i=>{
   const full=publicB1Guest.slides[i],partial={...structuredClone(full),lines:full.lines.slice(0,3),paragraphs:[[0,1,2]],discourseMapSourceLineCount:full.lines.length};
   const snapshot=classroomSourceSnapshot(publicB1Guest.slides,true);slideViewSources.set(partial,snapshot);const markup=classroomDiscourseMarkup(partial,{mapOnly:true}),el=document.createElement('div');el.innerHTML=markup;
   const exact=[...el.querySelectorAll('[data-source-sentence]')].map(n=>n.textContent);partial.discourseMap.nodes[0].sourceLineIndices=[0,1,99];const invalid=classroomDiscourseMarkup(partial,{mapOnly:true});
   return {exact,invalid};
  },articleIndex);assert.deepEqual(partial.exact,lesson.slides[articleIndex].lines.map(l=>l.zh));assert.equal(partial.invalid,'');
  const button=d.locator('[data-map-toggle]');assert.equal(await d.locator('[data-map-nodes]').isVisible(),false);await button.click();assert.equal(await d.locator('[data-map-node]').count(),4);
  await d.locator('[data-map-node]').nth(2).click();assert.equal(await article.locator('[data-map-active]').count(),1);assert.equal(await article.locator('[data-map-active]').getAttribute('data-map-paragraph'),'2');assert.equal(await article.locator('[data-source-sentence]').count(),12);
  assert(await article.evaluate(e=>e.closest('.classroom-slide').scrollWidth<=e.closest('.classroom-slide').clientWidth+3));
  if(process.env.HUAYU_PROSE_SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.HUAYU_PROSE_SCREENSHOT_DIR,'map-'+size.width+'.png')});
  await p.keyboard.press('Escape');assert.equal(await d.locator('[data-map-nodes]').isVisible(),false);assert.equal(await article.locator('[data-map-active]').count(),0);
  const nextMapIndex=lesson.slides.findIndex((s,i)=>i>articleIndex&&s.lessonTiming?.phaseId==='ppp-text'&&s.lessonTiming?.pppStage==='P2');await jump.selectOption(String(nextMapIndex));await d.locator('[data-map-open]').click();const dialog=d.locator('.classroom-map-dialog[open]');await dialog.waitFor();assert.equal(await dialog.locator('[data-source-sentence]').count(),12);await p.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
 }
 const lexIndex=lesson.slides.findIndex(s=>s.lessonTiming?.phaseId==='ppp-lex'&&s.vocab?.length&&s.slideKeywordGloss?.length);await jump.selectOption(String(lexIndex>=0?lexIndex:lesson.slides.findIndex(s=>s.lessonTiming?.phaseId==='ppp-lex'&&s.vocab?.length)));const guide=d.locator('.slide-guide');await guide.locator('summary').click();await guide.locator('[data-slide-guide-mode=py]').selectOption('keyword');assert(await d.locator('.classroom-slide [data-aid=py]:visible').count()>0);assert.equal(await guide.locator('[data-slide-guide-mode=tr] option:not([value=none]):not([value=en])').count(),0);
 await jump.selectOption(String(anchorIndex));assert.equal(await d.locator('.slide-guide,.classroom-slide [data-aid=py]:visible').count(),0);
 await jump.selectOption(String(lexIndex>=0?lexIndex:lesson.slides.findIndex(s=>s.lessonTiming?.phaseId==='ppp-lex'&&s.vocab?.length)));assert.equal(await d.locator('.slide-guide [data-slide-guide-mode=py]').inputValue(),'none');
 console.log('prose',size.width,JSON.stringify({paragraphs:proseGeometry.paragraphs.length,sentences:actualParagraphs.flat().length,sameLineBoundaries:proseGeometry.sameLineBoundaries,maxTokenExtraWidth:proseGeometry.maxTokenExtraWidth,maxBoundaryGap:proseGeometry.maxBoundaryGap}));
 if(process.env.HUAYU_PROSE_SCREENSHOT_DIR)for(const [label,index] of [['production',lesson.slides.findIndex(s=>s.productionTask?.mode==='communicative')],['extension',lesson.slides.findIndex(s=>s.lessonTiming?.extensionDialogue&&s.lines?.length)]]){
  if(index<0)continue;await jump.selectOption(String(index));if(lesson.slides[index].imageId)await d.locator('.classroom-slide img:not([hidden])').waitFor();
  await p.screenshot({path:path.join(process.env.HUAYU_PROSE_SCREENSHOT_DIR,label+'-'+size.width+'.png')});
 }
 const result=await p.evaluate(async ()=>{
  const modal=document.querySelector('#classroom-presenter'),shell=modal.querySelector('.classroom-shell'),slide=modal.querySelector('.classroom-slide'),footer=modal.querySelector('.classroom-screen-nav'),stage=modal.querySelector('.classroom-stage'),jump=modal.querySelector('[data-class-jump]');
  const failures=[],stats={slides:0,images:0,questions:0,answers:0,exampleRows:0,grammarRows:0,roleRows:0,sortRows:0,scrollPages:0,initialScroll:0,initialScrollMax:0,answerScroll:0,answerScrollMax:0,newVocabularyLines:0,newVocabularyAnswers:0,newConstructionAnswers:0,teachingVideoSplit:0,productionTasks:0,extensionPages:0,extensionTurns:0,constructionPills:0,zoomImages:0};
  const tick=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const wait=async(pred,what)=>{for(let k=0;k<180;k++){if(pred())return;await new Promise(r=>setTimeout(r,15))}throw Error(what)};
  const font=getComputedStyle(slide).fontSize;
  const check=(num,state)=>{
   const f=footer.getBoundingClientRect(),a=stage.getBoundingClientRect();
   if(getComputedStyle(slide).fontSize!==font)failures.push([num,state,'body font changed']);
   if(modal.scrollHeight>modal.clientHeight+2||shell.scrollHeight>shell.clientHeight+2||slide.scrollWidth>slide.clientWidth+3)failures.push([num,state,'overflow',modal.scrollHeight,modal.clientHeight,shell.scrollHeight,shell.clientHeight,slide.scrollWidth,slide.clientWidth]);
   if(f.bottom>innerHeight+2||a.bottom>f.top+1)failures.push([num,state,'pager/stage alignment']);
   if(modal.querySelector('[data-class-screen-caption]')||/畫面 [0-9]+/.test(footer.textContent))failures.push([num,state,'hidden continuation count']);
   if(modal.querySelector('[data-class-pos]').textContent!=='第 '+num+'／'+publicB1Guest.slides.length+' 張')failures.push([num,state,'single page index']);
  };
  const isVisible=el=>!el.closest('[hidden]')&&!!el.getClientRects().length;
  let pillContract=null;
  const verifyPills=(num,state)=>{
   for(const marker of slide.querySelectorAll('[data-huayu-layout=form] .cx-fixed')){
    if(!isVisible(marker))continue;
    const c=getComputedStyle(marker),r=marker.getBoundingClientRect(),key=JSON.stringify([c.fontSize,c.fontWeight,c.lineHeight,c.paddingTop,c.paddingBottom,c.paddingLeft,c.paddingRight,r.height]);
    if(!pillContract)pillContract=key;else if(key!==pillContract)failures.push([num,state,'inconsistent construction pill',marker.textContent,pillContract,key]);
    stats.constructionPills++;
   }
  };
  for(let i=0;i<publicB1Guest.slides.length;i++){
   jump.value=String(i);jump.dispatchEvent(new Event('change'));await tick();const s=publicB1Guest.slides[i];stats.slides++;
   const enToggle=slide.querySelector('[data-task-en-toggle]'),enText=slide.querySelector('[data-task-en-content]');if(!!enToggle!==!!classroomTaskEnglish(s))failures.push([i+1,'missing or extra task English']);if(enToggle){if(!enText.hidden||enText.textContent!==s.studentTaskEn.trim())failures.push([i+1,'task English not exact or initially hidden']);enToggle.click();if(enText.hidden)failures.push([i+1,'task English click failed']);enToggle.click();}
   if(slideModuleId(s)!=='lex'&&(modal.querySelector('.slide-guide')||slide.querySelector('[data-slide-keyword],[data-aid]')))failures.push([i+1,'inappropriate non-vocabulary aids']);
   if(s.imageId){await wait(()=>{const im=slide.querySelector('.deck-scene img');return im&&im.complete&&im.naturalWidth>0&&!im.hidden},'image '+(i+1));stats.images++;await wait(()=>{const z=slide.querySelector('[data-class-image-zoom]');return z&&!z.hidden},'magnifier '+(i+1));stats.zoomImages++;}else if(slide.querySelector('[data-class-image-zoom]'))failures.push([i+1,'magnifier without image']);
   const initialScene=slide.querySelector('.deck-scene'),content=slide.querySelector('.deck-learning>[data-slide-asset-dependent],.deck-learning>div');
   if(initialScene&&content&&initialScene.getBoundingClientRect().bottom>content.getBoundingClientRect().top+1)failures.push([i+1,'scene not above text']);
   if(slide.querySelector('.deck-lesson-vocabulary')||[...slide.querySelectorAll('.slide-reading-label')].some(e=>e.textContent==='延伸活動'))failures.push([i+1,'unnecessary labels']);
   if(slide.querySelector('[data-slide-student-title]'))failures.push([i+1,'duplicated large title']);
   if(!slide.querySelector('.slide-student-action')?.textContent.startsWith('任務：'))failures.push([i+1,'task not explicit']);
   const kind=s.sourceCoverage?.kind||s.lessonTiming?.coverageKind;
   const text=[...slide.querySelectorAll('.slide-line-flow')];if(A(s.paragraphs).length&&slide.querySelectorAll('.classroom-projected-paragraph').length!==s.paragraphs.length)failures.push([i+1,'full source lost paragraph structure']);
   if(kind==='vocab-examples'){
    const targets=s.sourceCoverage?.targets||s.lessonTiming?.coverageTargets||[];
    for(const row of text){
     const hit=[...row.querySelectorAll('.slide-target-keyword')].map(e=>e.textContent),literal=targets.filter(w=>row.textContent.includes(w));
     if(hit.some(w=>!targets.includes(w))||literal.some(w=>!hit.includes(w)))failures.push([i+1,'target underlining',hit,literal]);
     if(hit.some(w=>getComputedStyle([...row.querySelectorAll('.slide-target-keyword')].find(e=>e.textContent===w)).textDecorationStyle!=='dotted'))failures.push([i+1,'target not dotted']);
     stats.exampleRows++;
    }
   }
   if(kind==='grammar-examples')for(const row of text){
    const marks=[...row.querySelectorAll('.cx-fixed')].map(e=>e.textContent),exact=slidePatternAnchors(s,row.textContent);
    if(JSON.stringify(marks)!==JSON.stringify(exact)||!marks.length||row.querySelector('.slide-target-keyword'))failures.push([i+1,'construction anchors',marks,exact]);stats.grammarRows++;
   }
   if(slidePppStage(s)==='產出'&&!['source-practice','text','dialog','source-text','source-dialog'].includes(kind)&&slideModuleId(s)!=='cando'&&text.length)failures.push([i+1,'pre-disclosed P3 model']);
   const targetWords=slideTargetVocabulary(s);
   const verifyTargets=(element,raw,kind)=>{
    const marks=[...element.querySelectorAll('.slide-target-keyword')].map(e=>e.textContent),literal=targetWords.filter(w=>raw.includes(w));
    if(marks.some(w=>!targetWords.includes(w))||literal.some(w=>!marks.includes(w)))failures.push([i+1,kind,'target underline',literal,marks]);
    if(marks.some(w=>getComputedStyle([...element.querySelectorAll('.slide-target-keyword')].find(e=>e.textContent===w)).textDecorationStyle!=='dotted'))failures.push([i+1,kind,'target style']);
    if(raw.includes('教學影片')&&targetWords.includes('教學')&&targetWords.includes('影片')){if(marks.includes('教學')&&marks.includes('影片')&&!marks.includes('教學影片'))stats.teachingVideoSplit++;else failures.push([i+1,kind,'combined target swallowed']);}
   };
   if(slideModuleId(s)==='lex'&&slidePppStage(s)==='呈現'&&targetWords.length&&kind==='target')for(const row of text){verifyTargets(row,row.textContent,'new P1');stats.newVocabularyLines++;}
   verifyPills(i+1,'initial');const overflow=slide.scrollHeight-slide.clientHeight;if(overflow>2){stats.initialScroll++;stats.initialScrollMax=Math.max(stats.initialScrollMax,overflow);}
   const actual=A(s.questions).filter(q=>q?.prompt),qa=[...slide.querySelectorAll('[data-class-questions] [data-question]')];
   if(qa.length!==actual.length||qa.some(x=>!isVisible(x)))failures.push([i+1,'missing question',qa.length,actual.length]);stats.questions+=qa.length;
   const bs=[...slide.querySelectorAll('[data-class-answer]')];
   if(s.productionTask?.mode==='communicative'&&actual.length===1&&T(actual[0].prompt,2000)===T(s.studentTask,2000)){
    stats.productionTasks++;const card=qa[0];
    if(!card?.hasAttribute('data-production-reference')||card.querySelector('.classroom-q-head .deck-q-number')||card.querySelector('[data-answer-content]:not([hidden])')||card.innerText.includes(actual[0].prompt)||bs.some(b=>b.textContent!=='顯示參考說法'))failures.push([i+1,'production task duplicated or answer pre-disclosed']);
    const hints=slide.querySelector('[data-production-scaffold]');if(A(s.productionTask.scaffold).length&&(!hints||hints.open))failures.push([i+1,'production hint not optional']);
   }
   if(s.lessonTiming?.extensionDialogue||s.dialogueOrigin==='extension'){
    stats.extensionPages++;stats.extensionTurns+=slide.querySelectorAll('.classroom-extension-dialogue .deck-dialogue').length;
    if(!slide.querySelector('[data-dialogue-origin=extension]')||/教材原文/.test(slide.querySelector('[data-dialogue-origin=extension]').textContent.replace('非教材原文',''))||slide.querySelector('.classroom-dialogue-reveal'))failures.push([i+1,'extension misrepresented source']);
    if(slidePppStage(s)!=='產出'&&A(s.lines).length!==slide.querySelectorAll('.classroom-extension-dialogue .deck-dialogue').length)failures.push([i+1,'extension cannot read full role dialogue']);
    if(A(s.lines).every(l=>!okAudio(l.voice))&&slide.querySelector('.classroom-extension-dialogue audio'))failures.push([i+1,'fake extension audio']);
   }
   if(bs.length!==actual.filter(q=>q.answer||okAudio(q.answerVoice)).length)failures.push([i+1,'spurious reference button']);
   const answers=[];
   for(const b of bs){if(b.closest('.deck-q-item').querySelector('[data-answer-content]').hidden)b.click();const ans=b.closest('.deck-q-item').querySelector('[data-answer-content]');answers.push(ans);if(answers.some(a=>!isVisible(a)))failures.push([i+1,'previous reference vanished']);stats.answers++;
    const model=actual[Number(b.dataset.classAnswer)-1]?.answer||'',anchor=slidePatternAnchors(s,model);
    if(slideModuleId(s)==='lex'&&targetWords.length&&model){verifyTargets(ans,model,'reference');if(targetWords.some(w=>model.includes(w)))stats.newVocabularyAnswers++;}
    if(slideModuleId(s)==='form'&&anchor.length){
     const actualMarks=[...ans.querySelectorAll('.cx-fixed')].map(e=>e.textContent);
     if(JSON.stringify(actualMarks)!==JSON.stringify(anchor)||ans.querySelector('.slide-target-keyword'))failures.push([i+1,'new construction reference anchors',anchor,actualMarks]);
     stats.newConstructionAnswers++;
    }}
   if(bs.length){const first=bs[0];first.click();if(!first.closest('.deck-q-item').querySelector('[data-answer-content]').hidden||answers.slice(1).some(a=>!isVisible(a)))failures.push([i+1,'independent toggle error']);first.click();}
   const role=slide.querySelector('.classroom-r2-dialogue');if(role){stats.roleRows+=role.querySelectorAll('.classroom-role-turn').length;if(!role.querySelector('.classroom-role-turn strong')||/\b\d+[.．]\s*[AB]/u.test(role.textContent)||!slide.querySelector('.slide-student-action').textContent.includes('角色 B'))failures.push([i+1,'role labeling']);}
   const sort=slide.querySelector('[data-class-sort]');if(sort){const rows=[...sort.querySelectorAll('ol>li')],count=rows.length;stats.sortRows+=count;if(count<3)failures.push([i+1,'sorting split']);const before=rows.map(r=>r.dataset.sortKey);rows[1].querySelector('[data-sort-up]').click();const after=[...sort.querySelectorAll('ol>li')].map(r=>r.dataset.sortKey);if(after[0]!==before[1]||after[1]!==before[0]||after.length!==before.length)failures.push([i+1,'sorting does not work']);}
   const answerOverflow=slide.scrollHeight-slide.clientHeight;if(answerOverflow>2){stats.scrollPages++;stats.answerScroll++;stats.answerScrollMax=Math.max(stats.answerScrollMax,answerOverflow);}
   await tick();verifyPills(i+1,'revealed');check(i+1,'all revealed');
  }
  return {stats,failures};
 });
 console.log(size.width+'x'+size.height,JSON.stringify(result));
 assert.equal(result.stats.slides,lesson.slides.length);assert.equal(result.stats.images,lesson.slides.filter(s=>s.imageId).length);assert.ok(result.stats.answers>0,'teacher projection can reveal references');assert.ok(result.stats.constructionPills>40);assert.equal(result.stats.zoomImages,result.stats.images);assert.ok(result.stats.roleRows>0);assert.ok(result.stats.sortRows>0);assert.equal(result.stats.productionTasks,lesson.slides.filter(s=>s.productionTask?.mode==='communicative'&&s.questions?.length===1&&s.questions[0].prompt.trim()===s.studentTask.trim()).length);assert.equal(result.stats.extensionPages,lesson.slides.filter(s=>s.lessonTiming?.extensionDialogue||s.dialogueOrigin==='extension').length);assert.equal(result.stats.extensionTurns,lesson.slides.filter(s=>s.lessonTiming?.extensionDialogue||s.dialogueOrigin==='extension').reduce((n,s)=>n+s.lines.length,0));if(lesson.reader.classroomRevision){assert.ok(result.stats.newVocabularyLines>0);assert.ok(result.stats.newVocabularyAnswers>0);assert.ok(result.stats.newConstructionAnswers>0);assert.ok(result.stats.teachingVideoSplit>0);if(size.width>=820)assert(result.stats.initialScroll<=4,'ordinary initial desktop/tablet frames should fit; dense original material may scroll');}assert.equal(result.failures.length,0,JSON.stringify(result.failures.slice(0,12)));
 // Teacher's own downloaded HTML must use the same marker/zoom contract;
 // no server access is possible when this exported page is opened offline.
 const exported=await p.evaluate(async i=>{const original=publicB1Guest.slides[i],s=structuredClone(original),rows=slideLessonTerms(null,original);s.slideKeywordGloss=[...rows.values()].map(x=>({w:x.zh,py:x.py,values:x.values,lessonTerm:true}));s.image=await publicB1Asset(s.imageId,'image');delete s.imageId;return deckExport('離線教師版驗收',[s],0);},anchorIndex);
 const standalone=await browser.newPage({viewport:size}),standaloneErrors=[];standalone.on('pageerror',e=>standaloneErrors.push(e.message));await standalone.route('**/*',r=>r.abort());await standalone.setContent(exported);
 const exportedMarkers=standalone.locator('main section:visible .cx-fixed:visible'),readExport=()=>exportedMarkers.evaluateAll(es=>es.map(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return {font:c.fontSize,weight:c.fontWeight,line:c.lineHeight,height:r.height,width:r.width,x:r.x,y:r.y};}));
 const initialExport=await readExport();assert.equal(initialExport.length,2);assert(initialExport.every(x=>x.font===initialExport[0].font&&x.height===initialExport[0].height&&x.width===initialExport[0].width));
 assert.equal(await standalone.locator('main section:visible .slide-guide').count(),0);
 for(const control of await standalone.locator('[data-class-answer]').all())await control.click();
 assert((await readExport()).every(x=>x.height===initialExport[0].height&&x.font===initialExport[0].font));
 await standalone.locator('main section:visible .deck-scene img').click();await standalone.locator('.classroom-image-zoom-dialog[open]').waitFor();await standalone.keyboard.press('Escape');await standalone.locator('.classroom-image-zoom-dialog[open]').waitFor({state:'detached'});
 assert.equal(await standalone.locator('[data-answer-content]:visible').count(),answersCount);
 const sourceExport=await p.evaluate(i=>deckExport('離線篇章驗收',[structuredClone(publicB1Guest.slides[i])],0),articleIndex);await standalone.setContent(sourceExport);
 assert.equal(await standalone.locator('[data-source-sentence]').count(),12);assert.equal(await standalone.locator('[data-map-nodes]').isVisible(),false);await standalone.locator('[data-task-en-toggle]').click();assert.equal(await standalone.locator('[data-task-en-content]').innerText(),lesson.slides[articleIndex].studentTaskEn);await standalone.locator('[data-task-en-toggle]').click();
 if(lesson.slides[articleIndex].discourseMap){await standalone.locator('[data-map-toggle]').click();assert.equal(await standalone.locator('[data-map-node]').count(),4);await standalone.locator('[data-map-node]').nth(3).click();assert.equal(await standalone.locator('[data-map-active]').getAttribute('data-map-paragraph'),'3');await standalone.keyboard.press('Escape');assert.equal(await standalone.locator('[data-map-nodes]').isVisible(),false);}
 assert.deepEqual(standaloneErrors,[]);await standalone.close();
 assert.deepEqual(posts,[]);assert.deepEqual(remote,[]);assert.deepEqual(errors,[]);await d.locator('[data-class-close]').click();await d.waitFor({state:'detached'});await p.locator('#public-b1-deck').waitFor();await p.close();
}
(async()=>{const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox']});try{for(const size of [{width:1440,height:900},{width:820,height:1180},{width:390,height:844}])await run(browser,size);console.log('PASS actual guest classroom, one real slide per page, three viewport sizes, 3P navigation, independent reference answers, full source, target vocabulary, role and sorting activities, no remote writes.')}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
