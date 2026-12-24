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
    okImage: () => false,
    okAudio: () => false,
    normalizedSlideQuestions: value => (Array.isArray(value) ? value : []).filter(q => q && q.prompt).map(q => ({prompt: String(q.prompt), answer: String(q.answer || '')})),
    slideDirectTitle: s => s?.studentTitle || s?.title || ''
  };
  vm.createContext(ctx);
  vm.runInContext(script.slice(start, end) + '\n' + script.slice(normStart, normEnd) + '\n' + script.slice(helpersStart, helpersEnd) +
    '\n;({pppBlueprint,pppCheck,classroomSourceQuoteIssue,candoReviewSlide,normalizedSlides,lessonPlanSlots,lessonModuleGroups,slideModuleId,slidePppStage})', ctx);
  return vm.runInContext('({pppBlueprint,pppCheck,classroomSourceQuoteIssue,candoReviewSlide,normalizedSlides,lessonPlanSlots,lessonModuleGroups,slideModuleId,slidePppStage})', ctx);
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
  assert.match(action('ppp-lex',0), /功能的情境圖.*問答帶出一組相關詞彙/);
  assert.match(action('ppp-lex',1), /提取、搭配與操練/);
  assert.match(action('ppp-lex',2), /詞組或簡單句回答/);
  assert.match(action('ppp-form',1), /新情境並提問.*同一目標構式回答/);
  assert.match(action('ppp-form',2), /一至兩個.*反覆使用同一目標構式/);
  assert.match(action('ppp-dialog',0), /先不看文本聽.*搭配原文本聽.*原對話線索/);
  assert.match(action('ppp-dialog',1), /逐句跟讀.*教師演 A、學生演 B.*教師演 B、學生演 A/);
  assert.match(action('ppp-dialog',2), /平行情境/);
  assert.match(action('ppp-text',0), /完整原課文/);
  assert.match(action('ppp-text',1), /老師針對原課文相關段落提問，學生用原段/);
  assert.doesNotMatch(action('ppp-text',1), /轉到平行情境/);
  assert.match(action('ppp-text',2), /一部分篇章組織方式.*換平行情境/);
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
