// Blueprint, module grouping and backward-compatible slide normalization.
// Run: node --test tests/lesson-blueprint.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../launch.html', import.meta.url), 'utf8');
const script = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m => m[1]).at(-1);

function loadFns() {
  const start = script.indexOf('const SLIDE_METHOD_PHASES=');
  const end = script.indexOf('function prepDefaultBlueprint');
  const helpersStart = script.indexOf('function lessonTrack');
  const helpersEnd = script.indexOf('function lessonLimitScenes');
  const normStart = script.indexOf('function normalizedSlides');
  const normEnd = script.indexOf('const GUIDE_LANGS');
  assert.ok(start > 0 && helpersStart > 0 && normStart > 0);
  const ctx = {
    T: (x, n = 1200) => typeof x === 'string' ? x.trim().slice(0, n) : '',
    A: x => Array.isArray(x) ? x : [],
    studyReaderKey: x=>String(x||'').normalize('NFKC').replace(/\s+/gu,''),
    grammarFormKey: x=>String(x||''),
    okImage: () => false,
    okAudio: () => false,
    normalizedSlideQuestions: value => (Array.isArray(value) ? value : []).filter(q => q && q.prompt).map(q => ({prompt: String(q.prompt), answer: String(q.answer || '')})),
    slideDirectTitle: s => s?.studentTitle || s?.title || ''
  };
  vm.createContext(ctx);
  vm.runInContext(script.slice(start, end) + '\n' + script.slice(normStart, normEnd) + '\n' + script.slice(helpersStart, helpersEnd) +
    '\n;({pppBlueprint,pppCheck,classroomRelatedVocabulary,scopedPppBlueprint,classroomDesignIssue,classroomSourceQuoteIssue,candoReviewSlide,normalizedSlides,lessonPlanSlots,lessonModuleGroups,slideModuleId,slidePppStage})', ctx);
  return vm.runInContext('({pppBlueprint,pppCheck,classroomRelatedVocabulary,scopedPppBlueprint,classroomDesignIssue,classroomSourceQuoteIssue,candoReviewSlide,normalizedSlides,lessonPlanSlots,lessonModuleGroups,slideModuleId,slidePppStage})', ctx);
}

test('100-minute communicative blueprint keeps four PPP modules and adds Can-do review', () => {
  const api = loadFns();
  const plan = api.pppBlueprint('溝通型', 100, ['能說出計畫', '能詢問行程', '能改變地點再說']);
  assert.equal(plan.map(p => p.id).join(','), 'ppp-lex,ppp-form,ppp-dialog,ppp-text,ppp-cando');
  assert.equal(plan.slice(0, 4).map(p => p.slots.length).join(','), '3,3,4,4');
  assert.equal(plan[4].slots.length, 1);
  assert.equal(plan.reduce((n, p) => n + p.minutes, 0), 100);
  assert.equal(plan.flatMap(p => p.slots).reduce((n, s) => n + s.minutes, 0), 100);
  for (const phase of plan.slice(0, 4)) {
    assert.equal([...new Set(phase.slots.map(s => s.kind))].sort().join(','), '0,1,2');
  }
});

test('longer lessons can grow beyond the old five-page module cap without exceeding the service slot limit', () => {
  const api = loadFns();
  const plan = api.pppBlueprint('溝通型', 360, ['完成任務']);
  assert.ok(plan.slice(0, 4).some(p => p.slots.length > 5), 'a long lesson should be allowed more than five pages in a module');
  assert.ok(plan.every(p => p.slots.length <= 6));
  assert.equal(plan.reduce((n, p) => n + p.minutes, 0), 360);
});

test('normalizedSlides keeps lessonTiming and task cards, and lessonPlanSlots does not truncate', () => {
  const api = loadFns();
  const raw = Array.from({length: 18}, (_, i) => ({
    title: '第' + (i + 1) + '頁',
    studentTask: '說一句話',
    lines: [{zh: '我想去公園。'}],
    lessonTiming: {phaseId: i < 17 ? 'ppp-lex' : 'ppp-cando', phase: i < 17 ? '情境詞彙・呈現' : 'Can-do 回顧', minutes: 2},
    taskCard: i === 3 ? {title: '任務'} : undefined
  }));
  const slides = api.normalizedSlides(raw, []);
  assert.equal(slides.length, 18);
  assert.equal(slides[0].lessonTiming.phaseId, 'ppp-lex');
  assert.equal(slides[3].taskCard.title, '任務');
  const planned = api.lessonPlanSlots(slides);
  assert.equal(planned.length, 18);
  assert.equal(planned.filter(s => s.sourceLesson).length, 1);
  const groups = api.lessonModuleGroups(slides);
  assert.equal(groups.find(g => g.id === 'lex').pages.length, 17);
  assert.equal(groups.find(g => g.id === 'cando').pages.length, 1);
});

test('blueprint keeps tasks in production only and forbids dual-pattern comparison', () => {
  const api = loadFns();
  const plan = api.pppBlueprint('構式型', 100, ['能用本課構式說明條件']);
  const form = plan.find(p => p.id === 'ppp-form');
  assert.match(form.instruction, /P1、P2 的 studentTask 留空/);
  assert.match(form.instruction, /禁止同頁比較兩個無關句型/);
  assert.doesNotMatch(form.instruction, /並比較不同說法/);
  const action = (id, step) => plan.find(p => p.id === id).slots.find(s => s.kind === step).action;
  assert.match(action('ppp-lex',0), /功能的具體情境圖.*自問自答.*完整自然運用所有本組指定詞/);
  assert.match(action('ppp-lex',1), /完全相同的 sceneDescription.*參考回應合計自然使用全部本組詞/);
  assert.match(action('ppp-lex',2), /明列本組所有目標詞.*先描述新／平行情境圖/);
  assert.match(action('ppp-form',1), /沿用 P1 完全相同情境圖.*反覆運用同一目標構式/);
  assert.match(action('ppp-form',2), /第一題運用指定構式描述圖中事件.*第二題/);
  assert.match(action('ppp-dialog',0), /先不看文本聽.*搭配原文本聽.*原對話線索/);
  assert.match(action('ppp-dialog',1), /逐句跟讀.*教師演 A、學生演 B.*教師演 B、學生演 A/);
  assert.match(action('ppp-dialog',2), /平行情境/);
  assert.match(action('ppp-text',0), /教材按鈕全文閱讀/);
  assert.match(action('ppp-text',1), /本頁指定原課文段落.*參考回答使用完整原句/);
  assert.doesNotMatch(action('ppp-text',1), /轉到平行情境/);
  assert.match(action('ppp-text',2), /一至兩種篇章組織方式.*平行情境/);
  const review = api.candoReviewSlide({method: '構式型'}, plan[4], ['能用本課構式說明條件']);
  assert.doesNotMatch(review.teacherNotes, /週末計畫/);
  const phase = {id: 'ppp-form', slots: [{kind: 0}, {kind: 1}, {kind: 2}]};
  const leak = api.pppCheck(phase, [
    {title: '不論……都……', studentTask: '完成任務', lines: [{zh: '不論下雨都出門。'}, {zh: '不論多忙都運動。'}], questions: [{prompt: '天氣變了怎麼辦？', answer: '不論下雨都出門。'}]},
    {title: '換條件', studentTask: '', lines: [{zh: '不論晴天都爬山。'}], questions: [{prompt: '晴天呢？', answer: '不論晴天都爬山。'}]},
    {title: '整合', studentTask: '用兩個構式說計畫。', lines: [{zh: '不論下雨都帶傘。'}], questions: [{prompt: '你怎麼安排？', answer: '不論下雨都帶傘。'}]}
  ]);
  assert.equal(leak, '呈現或操練不應投影任務指令');
  const dual = api.pppCheck(phase, [
    {title: '比較句型：首先……其次……和不論……都……', studentTask: '', lines: [{zh: '首先準備，其次出門。'}, {zh: '不論下雨都出門。'}], questions: [{prompt: '找出兩個句型', answer: '兩個'}]},
    {title: '練習', studentTask: '', lines: [{zh: '不論晴天都爬山。'}], questions: [{prompt: '晴天呢？', answer: '不論晴天都爬山。'}]},
    {title: '產出', studentTask: '完成整合。', lines: [{zh: '不論下雨都帶傘。'}], questions: [{prompt: '你怎麼安排？', answer: '不論下雨都帶傘。'}]}
  ]);
  assert.equal(dual, '學生畫面出現任務套語或雙句型比較');
});

test('legacy slides without phaseId still group by readable labels', () => {
  const api = loadFns();
  assert.equal(api.slideModuleId({phase: '情境詞彙・練習'}), 'lex');
  assert.equal(api.slidePppStage({phase: '句型與構式・產出'}), '產出');
  assert.equal(api.slideModuleId({title: '今天學會了什麼？', phase: '回顧'}), 'cando');
});

test('dialogue P2 may have no fabricated comprehension question; construction P3 needs two descriptions', () => {
  const api=loadFns(), q=(prompt,answer)=>({prompt,answer});
  const slots=[{kind:0},{kind:1},{kind:2}];
  const dialogue=[
    {title:'聽他們怎麼說',lines:[{sp:'小蕙',zh:'本來約兩點。'},{sp:'小安',zh:'店還沒開，改成三點。'}],questions:[q('本來約幾點？','兩點。'),q('後來改幾點？','三點。')]},
    {title:'換你接話',lines:[],questions:[]},
    {title:'店今天比較晚開',studentTask:'和同伴確認新的見面時間。',lines:[],questions:[]}
  ];
  assert.equal(api.pppCheck({id:'ppp-dialog',slots},dialogue),'');
  dialogue[0].questions.pop();
  assert.match(api.pppCheck({id:'ppp-dialog',slots},dialogue), /兩組線索提問/);
  const form=[
    {title:'東西怎麼弄髒了？',sceneDescription:'一位學生站在房間裡，看著被雨淋濕的書包和外套。',questions:[q('外套乾不乾？','外套不乾。')],lines:[{zh:'外套被弄髒了。'},{zh:'書包被弄濕了。'}]},
    {title:'腳踏車怎麼了？',questions:[q('腳踏車怎麼了？','腳踏車被撞壞了。')]},
    {title:'行李怎麼了？',studentTask:'向服務人員說明。',questions:[q('箱子怎麼了？','箱子被壓壞了。')]}
  ];
  assert.match(api.pppCheck({id:'ppp-form',slots},form),/兩組描述提問/);
  form[2].questions.push(q('箱子裡的衣服呢？','衣服被弄髒了。'));
  assert.equal(api.pppCheck({id:'ppp-form',slots},form),'');
});

test('explicitly assigned lexical target must be used in P2 and P3 answers, not generic Q&A',()=>{
 const api=loadFns(),q=(prompt,answer)=>({prompt,answer});
 const phase={id:'ppp-lex',targets:['205 大樓','公園'],slots:[{kind:0},{kind:1},{kind:2}]};
 const slides=[
  {title:'你住在哪裡？',sceneDescription:'一位學生站在公園入口，看著遠處的一棟高樓建築。',vocab:[{w:'205大樓'},{w:'公園'}],lines:[{zh:'205大樓旁邊有一座公園。'}],questions:[q('大樓旁邊有什麼？','公園。')]},
  {title:'換你說一說',questions:[q('你想去哪裡？','我想去公園。'),q('大樓在哪裡？','公園旁。')]},
  {title:'跟朋友說地點',studentTask:'說你們約在哪裡。',questions:[q('你約在哪裡？','205 大樓旁。')]}
 ];
 assert.equal(api.pppCheck(phase,slides),'');
 slides[1].questions=[q('你喜歡嗎？','我喜歡。'),q('你累不累？','我很累。')];
 assert.match(api.pppCheck(phase,slides),/本組指定詞/);
 slides[1].questions=[q('你想去哪裡？','我想去公園。'),q('大樓在哪裡？','公園旁。')];
 slides[2].questions=[q('你覺得怎麼樣？','很好。')];
 assert.match(api.pppCheck(phase,slides),/本組指定詞/);
});
test('quote provenance checks actual original text/role rather than examples or exercise sections',()=>{
 const api=loadFns(),slots=[{kind:0},{kind:1},{kind:2}];
 const survey={text:[{zh:'小島上有一座燈塔。'},{zh:'海邊有許多小船。'}],dialog:[{sp:'小文',zh:'我本來約兩點。'},{sp:'小良',zh:'改成三點吧。'}]};
 const stage=(zh,sp='')=>({lines:[{zh,sp}]});
 const prose=[stage('小島上有一座燈塔。'),stage('海邊有許多小船。'),stage('任意新情境。')];
 assert.equal(api.classroomSourceQuoteIssue({id:'ppp-text',slots},prose,survey),'');
 prose[1]=stage('詞表例句：我喜歡去公園。');
 assert.match(api.classroomSourceQuoteIssue({id:'ppp-text',slots},prose,survey),/原課文段落/);
 prose[1]=stage('海邊有許多小船。');prose[0]=stage('改寫的原文。');
 assert.match(api.classroomSourceQuoteIssue({id:'ppp-text',slots},prose,survey),/原課文段落/);
 const dialog=[stage('我本來約兩點。','小文'),stage('改成三點吧。','小良'),stage('任意新情境。')];
 assert.equal(api.classroomSourceQuoteIssue({id:'ppp-dialog',slots},dialog,survey),'');
 dialog[1]=stage('改成三點吧。','小文');
 assert.match(api.classroomSourceQuoteIssue({id:'ppp-dialog',slots},dialog,survey),/角色及原句/);
});


test('new quality gate catches absent picture, repeated practice in production and single-word production',()=>{
 const api=loadFns(),q=(prompt,answer)=>({prompt,answer});
 const phase={id:'ppp-lex',targets:['圖書館','公園'],slots:[{kind:0},{kind:1},{kind:2}]};
 const intro={title:'公園在哪裡？',sceneDescription:'一名學生在圖書館門口，旁邊可以看到有樹木和長椅的公園。',vocab:[{w:'圖書館'},{w:'公園'}],lines:[{zh:'圖書館旁邊有公園。'}],questions:[q('圖書館旁邊有什麼？','公園。')]};
 const practice={title:'想去哪裡？',questions:[q('你想去哪裡？','我想去公園。'),q('下雨呢？','我想去圖書館。')]};
 const prod={title:'約朋友見面',studentTask:'說你想在哪裡跟朋友見面。',questions:[q('約在哪裡？','在圖書館門口。')]};
 assert.equal(api.pppCheck(phase,[intro,practice,prod]),'');
 assert.match(api.pppCheck(phase,[intro,practice,{...prod,questions:[q('看圖，你想去哪裡？','我想去圖書館。')]}]),/缺少對應情境圖描述/);
 assert.match(api.pppCheck(phase,[intro,practice,{...prod,questions:practice.questions}]),/完全重複操練/);
 assert.match(api.pppCheck(phase,[intro,practice,{...prod,questions:[q('約在哪邊？','圖書館。')]}]),/不只回答單詞/);
 assert.equal(api.pppCheck(phase,[intro,practice,{...prod,sceneDescription:intro.sceneDescription,questions:[q('看圖，約在哪裡？','在公園入口。')]}]),'');
 const form={id:'ppp-form',slots:phase.slots},formIntro={title:'你怎麼選？',sceneDescription:intro.sceneDescription,lines:[{zh:'如果下雨，就去圖書館。'},{zh:'如果晴天，就去公園。'}]};
 const production={title:'週末活動',studentTask:'告訴朋友你的備案。',questions:[q('週末下雨時呢？','如果週末下雨，我們就看電影。'),q('天晴呢？','如果天晴，我們就去爬山。')]};
 assert.match(api.pppCheck(form,[formIntro,practice,production]),/先有情境意義提問/);
 assert.equal(api.pppCheck(form,[{...formIntro,questions:[q('下雨時有哪一個室內地點？','圖書館。')]},practice,production]),'');
});

test('discourse practice reference returns the displayed original wording, not other paragraphs or inventions',()=>{
 const api=loadFns(),slots=[{kind:0},{kind:1},{kind:2}];
 const survey={text:[{zh:'小島上有一座燈塔。'},{zh:'海邊有許多小船。'}]};
 const base=[{lines:[{zh:'小島上有一座燈塔。'}]},{lines:[{zh:'海邊有許多小船。'}],questions:[{prompt:'海邊有什麼？',answer:'許多小船。'}]},{lines:[]}];
 assert.equal(api.classroomSourceQuoteIssue({id:'ppp-text',slots},base,survey),'');
 for(const answer of ['有一座燈塔。','有很多火車。']){base[1].questions[0].answer=answer;assert.match(api.classroomSourceQuoteIssue({id:'ppp-text',slots},base,survey),/定位至本頁原課文/);}
});

test('revision2 vocabulary grouping follows source relationship and not list neighbors',()=>{
 const a=loadFns(),v=['春天','醫院','開花','醫生','花朵','掛號','看病','獨立詞'].map(w=>({w}));
 const groups=a.classroomRelatedVocabulary(v,[{zh:'春天到了，花朵開花。'},{zh:'在醫院先掛號，再找醫生看病。'}]);
 const array=JSON.parse(JSON.stringify(groups));
 assert.deepEqual(array.flatMap(g=>g.targets).sort(),v.map(x=>x.w).sort());
 assert.ok(array.some(g=>g.targets.includes('春天')&&g.targets.includes('開花')&&g.targets.includes('花朵')));
 assert.ok(array.some(g=>g.targets.includes('醫院')&&g.targets.includes('掛號')&&g.targets.includes('醫生')));
 assert.ok(array.some(g=>g.targets.length===1&&g.targets[0]==='獨立詞'));
});
test('revision2 confirmed planning uses independent cycles, whole-text cycle and complete lexical synthesis without sessions',()=>{
 const a=loadFns(),rows=['明天去公園。','我們坐公車。','如果下雨，就在家。','下雨也能看書。'].map(zh=>({sp:'',zh}));
 const scope={active:{text:true,dialog:false},groups:[{targets:['公園','公車'],context:['明天坐公車去公園。']},{targets:['下雨','看書'],context:['下雨在家看書。']}],grammar:['如果……就……'],sourceBatches:{dialog:[],text:[rows.slice(0,2),rows.slice(2)]},vocabExamples:[],grammarExamples:[],worksheet:[],sessionMinutes:10};
 const plan=a.scopedPppBlueprint('溝通型',60,['能說出計畫'],scope);
 assert.equal(plan.reduce((s,p)=>s+p.minutes,0),60);assert(plan.every(p=>p.sessionIndex===1&&p.sessionTotal===1));
 const lex=plan.filter(p=>p.id==='ppp-lex'&&!p.integrated),synthesis=plan.filter(p=>p.integrated);
 assert.equal(lex.length,2);assert.equal(synthesis.length,1);
 assert.deepEqual(JSON.parse(JSON.stringify(synthesis[0].targets)),['公園','公車','下雨','看書']);
 assert.equal(lex[0].slots.filter(s=>s.overview).length,1);
 assert.equal(plan.filter(p=>p.id==='ppp-text').length,1);assert(!plan.some(p=>p.id==='ppp-dialog'));
 const text=plan.find(p=>p.id==='ppp-text');
 assert.equal(text.slots.filter(s=>s.kind===1&&!s.integration).length,2);
 assert.equal(text.slots.filter(s=>s.integration).length,1);
 assert.equal(text.slots.at(-1).kind,2);
 assert.deepEqual(JSON.parse(JSON.stringify(text.slots.filter(s=>s.kind===1&&!s.integration).flatMap(s=>s.originalLines))),rows);
});
test('revision2 rejects disconnected scene practice, partial target use, and pre-shown P3 answers',()=>{
 const a=loadFns(),q=(prompt,answer)=>({prompt,answer}),pic='小明和朋友坐公車到公園，公園裡有人走路。',scene2='小美和朋友坐公車去市場，市場旁有公園。';
 const phase={id:'ppp-lex',designRevision:2,targets:['公車','公園'],slots:[{kind:0},{kind:1},{kind:2}]};
 const slides=[{sceneDescription:pic,lines:[{zh:'小明坐公車。'},{zh:'他去公園找朋友。'}],vocab:[{w:'公車'},{w:'公園'}],questions:[q('小明怎麼去？','坐公車。')]},{sceneDescription:pic,questions:[q('小明坐什麼車？','他坐公車。'),q('他去哪裡？','他去公園。')]},{sceneDescription:scene2,studentTask:'看圖描述情境，再運用公車、公園說自己的生活。',questions:[q('圖中小美怎麼去？','她坐公車。'),q('你會去哪裡？','我會去公園。')]}];
 assert.equal(a.classroomDesignIssue(phase,slides),'');
 assert.match(a.classroomDesignIssue(phase,[slides[0],{...slides[1],sceneDescription:scene2},slides[2]]),/同一情境圖/);
 assert.match(a.classroomDesignIssue(phase,[slides[0],slides[1],{...slides[2],studentTask:'用公車說一說。'}]),/全部目標詞/);
 assert.match(a.classroomDesignIssue(phase,[slides[0],slides[1],{...slides[2],lines:[{zh:'預先給答案。'}]}]),/不可預先投影/);
 const text={id:'ppp-text',designRevision:2,slots:[{kind:0},{kind:1,originalLines:[{zh:'今天下雨。'},{zh:'我們在家。'}]},{kind:2}]};
 assert.match(a.classroomDesignIssue(text,[{}, {questions:[q('天氣怎樣？','下雨。')]}, {sceneDescription:pic,studentTask:'用原文組織方式描述新情境。',questions:[q('如何？','很好。'),q('為什麼？','很方便。')]}]),/完整涵蓋本段/);
});

test('content-only planning keeps all 130 construction cycles even beyond a legacy 360-minute cap',()=>{
 const a=loadFns(),grammar=Array.from({length:130},(_,i)=>'構式'+i+'……');
 const scope={active:{dialog:false,text:false},groups:[],grammar,sourceBatches:{dialog:[],text:[]},vocabExamples:[],grammarExamples:[],worksheet:[],sessionMinutes:10};
 const plan=a.scopedPppBlueprint('構式型',null,['能完成溝通任務'],scope);
 assert.equal(plan.filter(p=>p.id==='ppp-form').length,130);
 assert.equal(plan.flatMap(p=>p.slots).length,393);
 assert(plan.filter(p=>p.id==='ppp-form').every(p=>p.slots.map(s=>s.kind).join(',')==='0,1,2'));
 assert(plan.every(p=>p.sessionIndex===1&&p.sessionTotal===1));
 assert.deepEqual(JSON.parse(JSON.stringify(plan.filter(p=>p.id==='ppp-form').flatMap(p=>p.targets))),grammar);
});

test('latest text phases present full original before practice; no source dialogue gives labelled extension and no Can-do page',()=>{const a=loadFns(),rows=[{sp:'',zh:'第一段。'},{sp:'',zh:'第二段。'}],scope={active:{text:true,dialog:false},groups:[],grammar:[],sourceBatches:{dialog:[],text:rows.map(x=>[x])},worksheet:[],vocabExamples:[],grammarExamples:[]},plan=a.scopedPppBlueprint('溝通型',null,['能表達'],scope);assert(!plan.some(p=>p.id==='ppp-cando'));const d=plan.find(p=>p.id==='ppp-dialog'),t=plan.find(p=>p.id==='ppp-text');assert(d.extensionDialogue&&d.pedagogyRevision===3);assert.match(d.title,/延伸教材，非教材原文/);assert.equal(d.slots.map(s=>s.kind).join(','),'0,1,2');assert(t.slots[0].readingLead);assert.equal(t.slots.filter(s=>s.readingSource).flatMap(s=>s.originalLines).map(x=>x.zh).join(''),rows.map(x=>x.zh).join(''));assert(t.slots.findIndex(s=>s.readingComprehension)<t.slots.findIndex(s=>s.kind===1));});

test('latest P3 requires explicit visual description then autonomous transfer, not a word containing 圖',()=>{
 const a=loadFns(),q=(prompt,answer)=>({prompt,answer}),pic='居民在電腦前登記社區活動。',newPic='兩人在新的社區服務櫃台詢問預約規則。';
 const phase={id:'ppp-form',designRevision:2,pedagogyRevision:3,targets:['只要……就……'],slots:[{kind:0},{kind:1},{kind:2}]};
 const intro={sceneDescription:pic,lines:[{zh:'只要先預約，就可以使用空間。'},{zh:'只要資料完整，就可以完成申請。'}],questions:[q('先做什麼？','只要先預約，就可以使用空間。')]};
 const practice={sceneDescription:pic,questions:[q('要如何使用？','只要先預約，就可以使用空間。'),q('資料有什麼條件？','只要資料完整，就可以完成申請。')]};
 const prod={sceneDescription:newPic,studentTask:'先觀察圖片，用「只要……就……」描述圖中規則，再向同伴說明另個空間的使用條件。',productionTask:{mode:'communicative',role:'學生',audience:'同伴',purpose:'說明條件',product:'完整口語說明',scaffold:[],referenceOptional:true},questions:[q('你會怎麼向同伴說明？','只要先在櫃台登記，就可以使用空間。')]};
 assert.equal(a.classroomDesignIssue(phase,[intro,practice,prod]),'');
 for(const task of ['請用「只要……就……」說明設施借用條件和結果。','請用「只要……就……」說明活動中心借用流程。','先看地圖，再用「只要……就……」說明交通條件。','用「只要……就……」在新情境向朋友說明安排。','觀察圖片，用「只要……就……」說明圖中條件。']){
  assert.match(a.classroomDesignIssue(phase,[intro,practice,{...prod,studentTask:task}]),/先描述圖再延伸/);
 }
});

test('selected methods change concrete content-only activities but never change the accepted material or common 3P structure',()=>{
 const a=loadFns(),dialog=[{sp:'甲',zh:'星期六去公園嗎？'},{sp:'乙',zh:'如果下雨，我們就去圖書館。'}],text=['小王想坐公車去公園。','如果下雨，他就去圖書館。'].map(zh=>({sp:'',zh}));
 const scope={active:{dialog:true,text:true},groups:[{targets:['公園','公車'],context:[text[0].zh]}],grammar:['如果……就……'],sourceBatches:{dialog:[dialog],text:[text.slice(0,1),text.slice(1)]},worksheet:[],vocabExamples:[],grammarExamples:[]};
 const methods=['構式型','溝通型','任務型'],plans=methods.map(m=>a.scopedPppBlueprint(m,null,['能調整週末安排'],scope));
 const inventory=plan=>plan.map(p=>({id:p.id,targets:p.targets,slots:p.slots.map(({kind,originalLines,sourceOnly})=>({kind,originalLines,sourceOnly}))}));
 for(const plan of plans){assert.deepEqual(JSON.parse(JSON.stringify(inventory(plan))),JSON.parse(JSON.stringify(inventory(plans[0]))));assert.ok(plan.every(p=>p.id!=='ppp-cando'));for(const p of plan)for(const s of p.slots){assert(s.teacherStep&&s.teacherStep.length<=70);if(!s.sourceOnly)assert(s.action.startsWith(s.teacherStep));}}
 for(const id of ['ppp-lex','ppp-form','ppp-dialog','ppp-text']){
  const selected=plans.map(p=>p.find(x=>x.id===id&&!x.integrated));
  assert.equal(new Set(selected.map(p=>p.instruction)).size,3,id+' must have distinct phase rules as well as slot operations');
  for(const phase of selected){const p3=phase.slots.find(s=>s.kind===2&&!s.sourceOnly);assert(phase.instruction.includes('P3 '+p3.teacherStep));}
 }
 for(const id of ['ppp-lex','ppp-form','ppp-dialog','ppp-text'])for(let kind=0;kind<3;kind++){
  const steps=plans.map(p=>p.find(x=>x.id===id&&!x.integrated).slots.find(s=>s.kind===kind&&!s.sourceOnly&&(id!=='ppp-text'||kind!==0||s.readingComprehension)).teacherStep);
  assert.equal(new Set(steps).size,3,id+' P'+(kind+1)+' must have different teacher operations');
 }
 assert(plans[0].find(p=>p.id==='ppp-form').slots[0].teacherStep.includes('形式與功能'));
 assert(plans[1].find(p=>p.id==='ppp-dialog').slots[2].teacherStep.includes('澄清'));
 assert(plans[2].find(p=>p.id==='ppp-form').slots[2].teacherStep.includes('方案'));
});
