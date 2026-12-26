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
 assert(!/第 [123] 堂課/.test(await jump.innerHTML()));
 if(lesson.slides.some(s=>s.vocabularyOverview)){await module.selectOption('lex');const overviewIndex=lesson.slides.findIndex(s=>s.vocabularyOverview);await jump.selectOption(String(overviewIndex));const cards=d.locator('[data-class-overview-group]');assert.equal(await cards.count(),lesson.slides[overviewIndex].vocabularyOverview.length);await cards.first().click();assert.equal(await phase.inputValue(),'1');}
 await module.selectOption('form');await phase.selectOption('2');
 assert.match(await d.locator('[data-class-location]').textContent(),/結構.*P2 練習/);
 const recovered=Number(await jump.inputValue());assert(recovered>=0);
 await d.locator('[data-class-next]').click();assert.equal(Number(await jump.inputValue()),recovered+1);
 await d.locator('[data-class-prev]').click();assert.equal(Number(await jump.inputValue()),recovered);
 // All original source lines are visible together, with four original paragraphs
 // in the actual B1 lesson, no synthetic dialogue or partial excerpts.
 await d.locator('[data-class-material]').click();const material=d.locator('.classroom-material-dialog[open]');await material.waitFor();
 const materialLines=await material.locator('.classroom-original-paragraph p').evaluateAll(es=>es.map(el=>el.textContent));
 assert.deepEqual(materialLines,lesson.reader.lines.map(l=>(l.sp?l.sp+'：':'')+l.zh));
 assert.equal(await material.locator('.classroom-material-words li').count(),lesson.reader.vocab.length);
 assert.equal(await material.locator('.classroom-original-paragraph').count(),4);
 assert(await material.getByText('教材原例句',{exact:true}).count()>0);
 assert(await material.getByText('教材原活動',{exact:true}).count()>0);
 await material.locator('[data-class-material-close]').click();await material.waitFor({state:'detached'});
 const result=await p.evaluate(async ()=>{
  const modal=document.querySelector('#classroom-presenter'),shell=modal.querySelector('.classroom-shell'),slide=modal.querySelector('.classroom-slide'),footer=modal.querySelector('.classroom-screen-nav'),stage=modal.querySelector('.classroom-stage'),jump=modal.querySelector('[data-class-jump]');
  const failures=[],stats={slides:0,images:0,questions:0,answers:0,exampleRows:0,grammarRows:0,roleRows:0,sortRows:0,scrollPages:0,initialScroll:0,initialScrollMax:0,answerScroll:0,answerScrollMax:0,newVocabularyLines:0,newVocabularyAnswers:0,newConstructionAnswers:0,teachingVideoSplit:0};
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
  for(let i=0;i<publicB1Guest.slides.length;i++){
   jump.value=String(i);jump.dispatchEvent(new Event('change'));await tick();const s=publicB1Guest.slides[i];stats.slides++;
   if(s.imageId){await wait(()=>{const im=slide.querySelector('.deck-scene img');return im&&im.complete&&im.naturalWidth>0&&!im.hidden},'image '+(i+1));stats.images++;}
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
   const overflow=slide.scrollHeight-slide.clientHeight;if(overflow>2){stats.initialScroll++;stats.initialScrollMax=Math.max(stats.initialScrollMax,overflow);}
   const actual=A(s.questions).filter(q=>q?.prompt),qa=[...slide.querySelectorAll('[data-class-questions] [data-question]')];
   if(qa.length!==actual.length||qa.some(x=>!isVisible(x)))failures.push([i+1,'missing question',qa.length,actual.length]);stats.questions+=qa.length;
   const bs=[...slide.querySelectorAll('[data-class-answer]')];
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
   await tick();check(i+1,'all revealed');
  }
  return {stats,failures};
 });
 console.log(size.width+'x'+size.height,JSON.stringify(result));
 assert.equal(result.stats.slides,lesson.slides.length);assert.equal(result.stats.images,lesson.slides.filter(s=>s.imageId).length);assert.ok(result.stats.answers>0,'teacher projection can reveal references');assert.ok(result.stats.roleRows>0);assert.ok(result.stats.sortRows>0);if(lesson.reader.classroomRevision){assert.ok(result.stats.newVocabularyLines>0);assert.ok(result.stats.newVocabularyAnswers>0);assert.ok(result.stats.newConstructionAnswers>0);assert.ok(result.stats.teachingVideoSplit>0);if(size.width>=820)assert(result.stats.initialScroll<=4,'ordinary initial desktop/tablet frames should fit; dense original material may scroll');}assert.equal(result.failures.length,0,JSON.stringify(result.failures.slice(0,12)));
 assert.deepEqual(posts,[]);assert.deepEqual(remote,[]);assert.deepEqual(errors,[]);await d.locator('[data-class-close]').click();await d.waitFor({state:'detached'});await p.locator('#public-b1-deck').waitFor();await p.close();
}
(async()=>{const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox']});try{for(const size of [{width:1440,height:900},{width:820,height:1180},{width:390,height:844}])await run(browser,size);console.log('PASS actual guest classroom, one real slide per page, three viewport sizes, 3P navigation, independent reference answers, full source, target vocabulary, role and sorting activities, no remote writes.')}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
