// P0-1 / P0-2 / P0-3 static and sandboxed checks. No network, browser, database or credentials.
// Run from huayu-tongtongtong/: node --test tests/p0-demo-functions-secdef.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';

const here = p => new URL('../' + p, import.meta.url);
const read = p => readFileSync(here(p), 'utf8');
const html = read('launch.html');
const SECRET_PATTERNS = [
  /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, // JWT
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}/,                           // OpenAI-style key
  /\bsb_secret_[A-Za-z0-9_-]{10,}/,                               // Supabase secret key
  /SERVICE_ROLE_KEY\s*[:=]\s*['"][^'"]{8,}/,                      // literal service role value
  /password\s*[:=]\s*['"][^'"]{6,}/i
];
const assertNoSecrets = (name, text) => {
  for (const re of SECRET_PATTERNS) assert.doesNotMatch(text, re, name + ' must not contain credentials: ' + re);
};

// ---------------------------------------------------------------- P0-1
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
const BEGIN = '/* P0-1 reviewer/guest demo sandbox: begin.';
const END = '/* P0-1 reviewer/guest demo sandbox: end. */';
const demoSource = html.slice(html.indexOf(BEGIN), html.indexOf(END) + END.length);

test('P0-1 (1): every inline <script> in launch.html parses with vm.Script', () => {
  assert.ok(scripts.length >= 2, 'expected inline scripts');
  scripts.forEach((code, i) => assert.doesNotThrow(() => new vm.Script(code, {filename: 'launch.html#script' + i})));
});

test('P0-1 (2): login page offers the demo entry and the student guide, without hijacking student/poll routes', () => {
  assert.match(html, /id="demo-enter-btn"[^>]*>免登入體驗</);
  assert.match(html, /id="student-guide"/);
  assert.match(html, /登入與示範/);
  assert.match(html, /使用老師提供的帳號與密碼，進入課程或接續進度/);
  assert.match(html, /學生登入｜我的課程/);
  assert.match(html, /請使用老師發給你的固定學生帳號與密碼。班級 QR Code 只提供活動入口/);
  // Demo entry is only rendered and wired for the ordinary teacher login, never for student entries.
  assert.ok(html.includes("if(isStudent)view('學生登入'"));
  assert.ok(html.includes("+loginEntrySplit(form),'login-landing')"));
  assert.ok(html.includes("if(!liveStudentEntry())on('demo-enter-btn',demoEnter);"));
  // Existing routing and the anonymous poll guest RPC are untouched.
  const route = "if(classLinkParams.has('poll'))openAnonymousPollGuest();else if(classSeatToken)classSeatLogin();else if(liveKey)classQuestionEntry();else if(seatMode||seatResume)seatLogin();else login();";
  assert.ok(html.includes(route), 'new class-seat route preserves previous poll/live/legacy/ordinary routes');
  for (const [flags, expected] of [
    [{poll:true,classSeatToken:'fake',liveKey:'fake',seatMode:true},'poll'],
    [{classSeatToken:'fake',liveKey:'fake',seatMode:true},'classSeat'],
    [{liveKey:'fake',seatMode:true},'live'],
    [{seatMode:true},'legacy'], [{seatResume:true},'legacy'], [{},'login']
  ]) {
    const calls=[];
    vm.runInNewContext(route,{classLinkParams:{has:k=>k==='poll'&&!!flags.poll},
      classSeatToken:flags.classSeatToken,liveKey:flags.liveKey,seatMode:flags.seatMode,seatResume:flags.seatResume,
      openAnonymousPollGuest:()=>calls.push('poll'),classSeatLogin:()=>calls.push('classSeat'),
      classQuestionEntry:()=>calls.push('live'),seatLogin:()=>calls.push('legacy'),login:()=>calls.push('login')});
    assert.deepEqual(calls,[expected], 'exactly one expected entry route');
  }
  assert.ok(html.includes("if(!liveStudentEntry()&&typeof demoWanted==='function'&&demoWanted())demoEnter();"));
  assert.ok(html.includes("const classLinkParams=new URLSearchParams(location.hash.slice(1));"));
  assert.ok(html.includes("req('/rest/v1/rpc/huayu_launch_anonymous_poll_guest'"));
});

test('P0-1 (2): demo styles live in the existing main <style> block and reuse the design tokens', () => {
  const firstStyle = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
  for (const sel of ['.demo-banner{', '.demo-tabs{', '.entry-split{', '.demo-q{', '.demo-slide-full{']) {
    assert.ok(firstStyle.includes(sel), sel + ' belongs in the main <style> block');
    assert.equal(html.split('\n' + sel).length, 2, sel + ' top-level rule defined once');
  }
  assert.ok(firstStyle.includes('--pine:#20594c') && firstStyle.includes('--canvas:#f5f0e6'));
  assert.match(firstStyle, /\.demo-entry\{grid-column:1\/-1;[^}]*background:#1d4136/);
  assert.match(firstStyle, /@media\(max-width:760px\)\{\.entry-split,\.demo-grid,\.demo-match,\.tbcl-cando\{grid-template-columns:1fr\}/);
  assert.match(firstStyle, /\.demo-tabs\{display:flex;flex-wrap:wrap/);
});

test('P0-1 (2): demo sandbox has banner, exit, three full modules and no backend, network or storage calls', () => {
  assert.ok(demoSource.length > 2000, 'demo region markers found');
  assert.ok(demoSource.includes('評審／訪客免登入唯讀 Demo 體驗（不寫入正式資料）'));
  assert.ok(demoSource.includes('id="demo-exit-btn">返回登入'));
  for (const s of ['課堂簡報', '學生自學', '學習評量', 'TBCL 學習分析', '設計理念與使用說明']) assert.ok(demoSource.includes(s), s);
  const forbidden = [/\breq\(/, /\bapi\(/, /\bfetch\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /localStorage/, /sessionStorage/, /indexedDB/,
    /supabase/i, /\/functions\/v1/, /\/rest\/v1/, /\/auth\/v1/, /openai/i, /azure/i, /\bjwt\b/, /https?:\/\//, /import\(/];
  for (const re of forbidden) assert.doesNotMatch(demoSource, re, 'demo sandbox must not contain ' + re);
  const reviewer = read('reviewer-demo/index.html');
  assert.match(reviewer, /launch\.html#guest-demo/);
  assert.match(reviewer, /評審／訪客免登入唯讀 Demo 體驗（不寫入正式資料）/);
  assertNoSecrets('reviewer-demo', reviewer);
});

function loadDemo() {
  const calls = [];
  const forbid = name => (...a) => { calls.push(name); throw new Error(name + ' must not be called by the demo'); };
  const el = id => ({id, innerHTML: '', tabIndex: 0, attrs: {}, onclick: null, oninput: null, onkeydown: null, focus() {}, setAttribute(k, v) { this.attrs[k] = v; }, querySelector: () => null});
  const nodes = new Map();
  const ctx = {
    console, calls, nodes,
    Q: x => String(x ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])),
    $: id => { if (!nodes.has(id)) nodes.set(id, el(id)); return nodes.get(id); },
    on: (id, f) => { ctx.$(id).onclick = f; },
    view: (title, markup, cls) => { ctx.viewed = {title, markup, cls}; },
    login: () => { ctx.loggedIn = (ctx.loggedIn || 0) + 1; },
    status: () => {},
    document: {querySelector: () => ctx.$('demo-tabs')},
    window: {}, SpeechSynthesisUtterance: undefined, Date, setInterval, clearInterval,
    req: forbid('req'), api: forbid('api'), fetch: forbid('fetch'), XMLHttpRequest: forbid('XMLHttpRequest'),
    localStorage: new Proxy({}, {get: () => forbid('localStorage')()}), sessionStorage: new Proxy({}, {get: () => forbid('sessionStorage')()})
  };
  vm.createContext(ctx);
  // Inject the pure, shared helpers that are outside the guest sandbox region in launch.html.
  const scalar=html.slice(html.indexOf('const A=x=>Array.isArray(x)?x:[], T='),html.indexOf('\n',html.indexOf('const A=x=>Array.isArray(x)?x:[], T=')));
  const recurrence=html.slice(html.indexOf('function tbclAnalysisMatch('),html.indexOf('function makeTbclAnalysis('));
  assert.ok(scalar.includes('T=')&&recurrence.includes('function tbclPatternTraces'));
  const api = vm.runInContext(scalar+'\n'+recurrence+'\n'+demoSource + '\n;({DEMO_LESSON,DEMO_STAGES,demoFresh,demoPanelHTML,demoEnter,demoExit,demoSpeak,demoGrade,demoSlideCount,demoExamCount,loginEntrySplit,get state(){return demoState}})', ctx);
  return {ctx, api};
}

test('P0-1 (2): full presentation renders complete slides and navigation works', () => {
  const {ctx, api} = loadDemo();
  api.demoEnter();
  assert.equal(ctx.viewed.cls, 'demo-mode');
  assert.ok(ctx.viewed.markup.includes('demo-exit-btn') && ctx.viewed.markup.includes('role="tablist"'));
  assert.ok(ctx.viewed.markup.includes('評審／訪客免登入唯讀 Demo 體驗（不寫入正式資料）'));
  const stage = ctx.nodes.get('demo-stage');
  const click = dataset => stage.onclick({target: {closest: () => ({dataset, disabled: false})}});
  assert.equal(api.DEMO_LESSON.slides.length, 14);
  assert.equal(api.demoSlideCount(), 14);
  assert.match(stage.innerHTML, /第 1／14 張/);
  assert.match(stage.innerHTML, /你週末想去哪裡？/);
  assert.match(stage.innerHTML, /demo-vocab-hl classroom-aid-word">週末<\/mark>[\s\S]*demo-vocab-hl classroom-aid-word">出門<\/mark>/);
  assert.match(stage.innerHTML, /assets\/demo\/demo-vocab-1\.webp/);
  assert.match(stage.innerHTML, /demo-vocab-hl/);
  assert.doesNotMatch(stage.innerHTML, /本頁詞語：/);
  assert.match(stage.innerHTML, /四個教學模組＋課末回顧/);
  const modules = [...stage.innerHTML.matchAll(/data-purpose="module" data-module="([^"]+)"/g)].map(m => m[1]);
  assert.equal(modules.length, 4, 'exactly four instructional modules');
  assert.equal(new Set(modules).size, 4, 'each instructional module has its own group');
  assert.ok(!modules.includes('cando'), 'Can-do is not a fifth teaching module');
  assert.equal((stage.innerHTML.match(/data-purpose="reflection" data-module="cando"/g) || []).length, 1);
  assert.match(stage.innerHTML, /課末回顧｜Can-do/);
  assert.match(stage.innerHTML, /簡報內容架構/);
  assert.match(stage.innerHTML, /教師帶課指引/);
  assert.doesNotMatch(stage.innerHTML, /五大模塊導覽|這是完整課堂簡報：可依五大模塊翻頁/);
  assert.match(stage.innerHTML, /情境詞彙/);
  click({act: 'slide', i: '1', key: 'slide-next'});
  assert.equal(api.state.slide, 1);
  assert.match(stage.innerHTML, /天氣好的話，去爬山/);
  click({act: 'slide-to', i: '13', key: 'thumb-13'});
  assert.equal(api.state.slide, 13);
  assert.match(stage.innerHTML, /今天學會了什麼？/);
  assert.match(stage.innerHTML, /disabled/);
  click({act: 'slide', i: '-1', key: 'slide-prev'});
  assert.equal(api.state.slide, 12);
  click({act: 'slide-to', i: '3', key: 'thumb-3'});
  assert.match(stage.innerHTML, /課堂任務｜週末計畫訪問/);
  click({act: 'task-timer-start', i: '0', key: 'task-timer-0'});
  assert.equal(api.state.timer.running, true);
  click({act: 'slide-add', key: 'slide-add'});
  assert.equal(api.demoSlideCount(), 15);
  click({act: 'slide-delete', key: 'slide-delete'});
  assert.equal(api.demoSlideCount(), 14);
  click({act: 'slide-reset', key: 'slide-reset'});
  assert.equal(api.demoSlideCount(), 14);
  for (const slide of api.DEMO_LESSON.slides) {
    assert.ok(slide.h && slide.task && slide.point && slide.lines.length, slide.h);
  }
  assert.deepEqual(ctx.calls, [], 'no backend, network or storage access');
});

test('P0-1 (2): full self-study renders complete lesson content and interactive exercises', () => {
  const {ctx, api} = loadDemo();
  api.demoEnter();
  const stage = ctx.nodes.get('demo-stage');
  const tabs = ctx.nodes.get('demo-tabs');
  const click = dataset => stage.onclick({target: {closest: () => ({dataset, disabled: false})}});
  tabs.onclick({target: {closest: () => ({dataset: {stage: '1'}, focus() {}})}});
  assert.equal(api.state.stage, 1);
  assert.match(stage.innerHTML, /自學進度導覽/);
  assert.match(stage.innerHTML, /① 聽讀對話/);
  click({act: 'study-go', id: 'dialogue', key: 'study-dialogue'});
  assert.equal(api.state.study, 'dialogue');
  assert.match(stage.innerHTML, /大衛，這個週末你有空嗎？/);
  assert.match(stage.innerHTML, /跟讀提示/);
  assert.match(stage.innerHTML, /Xiǎoměi/);
  assert.equal(api.DEMO_LESSON.lines.length, 7);
  click({act: 'speak-line', i: '0', key: 'line-0'});
  assert.match(api.state.speech, /不支援本機朗讀/);
  click({act: 'study-go', id: 'vocab', key: 'study-vocab'});
  assert.match(stage.innerHTML, /生詞卡/);
  click({act: 'flip', key: 'flip'});
  assert.equal(api.state.flipped, true);
  click({act: 'card', i: '1', key: 'card-next'});
  assert.equal(api.state.card, 1);
  click({act: 'study-go', id: 'grammar', key: 'study-grammar'});
  assert.match(stage.innerHTML, /還是……吧/);
  assert.match(stage.innerHTML, /當頁小檢核/);
  click({act: 'grammar-check', q: '0', i: '0', key: 'gc0-0'});
  assert.equal(api.state.grammarPick[0], 0);
  click({act: 'study-go', id: 'practice', key: 'study-practice'});
  assert.match(stage.innerHTML, /課文填空/);
  assert.match(stage.innerHTML, /情境遷移任務/);
  assert.doesNotMatch(stage.innerHTML, /下一張字卡/);
  click({act: 'study-check', q: '0', i: '1', key: 'sc0-1'});
  assert.equal(api.state.checkPick[0], 1);
  assert.match(stage.innerHTML, /答對了/);
  stage.oninput({target: {dataset: {act: 'cloze', i: '0'}, value: '話'}});
  click({act: 'cloze-check', i: '0', key: 'cloze-check-0'});
  assert.equal(api.state.clozeOk[0], true);
  click({act: 'match-word', i: '0', key: 'mw-0'});
  click({act: 'match-tr', i: '0', key: 'mt-0'});
  assert.equal(api.state.matched[0], true);
  click({act: 'study-complete', key: 'study-complete'});
  assert.equal(api.state.studyDone.practice, true);
  assert.deepEqual(ctx.calls, [], 'no backend, network or storage access');
});

test('P0-1 (2): full learning assessment contains exactly 20 questions, supports answering and grading, and makes 0 backend writes', () => {
  const {ctx, api} = loadDemo();
  api.demoEnter();
  const stage = ctx.nodes.get('demo-stage');
  const tabs = ctx.nodes.get('demo-tabs');
  const click = dataset => stage.onclick({target: {closest: () => ({dataset, disabled: false})}});
  tabs.onclick({target: {closest: () => ({dataset: {stage: '2'}, focus() {}})}});
  assert.equal(api.DEMO_LESSON.exam.length, 20);
  assert.equal(api.demoExamCount(), 20);
  assert.equal(api.DEMO_LESSON.exam.map(q => q.kind).join(','), [...Array(9).fill('閱讀'), ...Array(9).fill('聽力'), ...Array(2).fill('口語')].join(','));
  assert.match(stage.innerHTML, /閱讀 9 題/);
  assert.match(stage.innerHTML, /聽力 9 題/);
  assert.match(stage.innerHTML, /口語 2 題/);
  click({act: 'exam-start', key: 'exam-start'});
  assert.equal(api.state.examPhase, 'item');
  assert.match(stage.innerHTML, /第 1／20 題/);
  click({act: 'pick', i: '1', key: 'q0-1'});
  assert.equal(api.state.picked[0], 1);
  click({act: 'exam-next', key: 'exam-next'});
  assert.equal(api.state.examAt, 1);
  // Answer every item: choice questions take the keyed answer; speaking uses the sample sentence.
  const s = api.state;
  api.DEMO_LESSON.exam.forEach((q, i) => {
    if (q.type === 'speaking') s.spoken[i] = q.sample;
    else s.picked[i] = q.answer;
  });
  s.examAt = 19; s.examPhase = 'review';
  click({act: 'exam-submit', key: 'exam-submit'});
  assert.equal(api.state.examPhase, 'result');
  const grade = api.demoGrade(api.state);
  assert.equal(grade.total, 18);
  assert.equal(grade.right, 18);
  assert.equal(grade.score, 100);
  assert.match(stage.innerHTML, /客觀題成績 18／18 題/);
  assert.match(stage.innerHTML, /正確答案/);
  assert.match(stage.innerHTML, /口語 2 題由教師評分/);
  assert.doesNotMatch(stage.innerHTML, /逐字證據|誘答解析|<mark>/);
  ctx.nodes.get('demo-exit-btn').onclick();
  assert.equal(ctx.loggedIn, 1);
  assert.equal(api.state, null);
  assert.deepEqual(ctx.calls, [], 'no backend, network or storage access');
});

test('P0-1 (2): lesson evidence, TBCL data and reviewer entry stay consistent', () => {
  const {api} = loadDemo();
  const L = api.DEMO_LESSON;
  assert.equal(L.level, 'A2'); assert.equal(L.tbcl, '3');
  for (const q of L.exam) {
    if (q.type === 'speaking') {
      assert.ok(q.sample && q.keys.length >= 2, q.prompt);
      continue;
    }
    assert.ok(q.script.includes(q.evidence), 'evidence is verbatim in the material: ' + q.evidence);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
    q.options.forEach((o, i) => assert.equal(Boolean(o.why), i !== q.answer, 'each distractor has a rationale'));
  }
  const text = L.lines.map(x => x[1]).join('');
  const index = JSON.parse(read('data/tbcl-2026-index.json')).words;
  for (const w of L.words) {
    assert.ok(text.includes(w.w), w.w + ' appears in the text');
    assert.ok(text.includes(w.ex.replace(/[。！？]$/u, '')), w.w + ' example is quoted verbatim from the text');
    const row = index.find(r => r[0] === w.no);
    assert.ok(row, 'TBCL entry ' + w.no);
    assert.equal(row[2], w.mark, w.w + ' TBCL mark');
    assert.ok(row[1].replace(/\d/g, '').split(/[／/]/).includes(w.w), w.w + ' matches TBCL entry ' + w.no);
  }
  const grammar = JSON.parse(read('data/tbcl-2026-index.json')).grammar;
  for (const g of L.grammar) assert.equal(grammar.find(r => r[0] === g.no)?.[2], '3', g.p + ' is a level 3 grammar point');
  for (let i = 0; i < 3; i++) assert.ok(api.demoPanelHTML({...api.demoFresh(), stage: i}).length > 300);
  assert.match(api.loginEntrySplit(), /demo-enter-btn/);
  const fresh = api.demoFresh();
  fresh.examPhase = 'result';
  assert.match(api.demoPanelHTML({...fresh, stage: 2}), /尚未|成績|參考答案|你的作答/);
});

test('P0-1 (2): language assistance keeps English on a subordinate line and does not write data', () => {
  const firstStyle = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
  assert.match(firstStyle, /\.guide-block\{display:block;width:100%;max-width:100%;min-width:0/);
  assert.match(firstStyle, /\.guide-sentence-tr\{display:block;[^}]*overflow-wrap:anywhere/);
  assert.match(firstStyle, /\.guide-keyword-tr\{display:flex;flex-wrap:wrap/);
  assert.doesNotMatch(firstStyle, /\.guide-inline:has\(\.guide-top,\.guide-word-tr\)\{line-height:2\.35\}/);
  assert.match(html, /return '<span class="guide-block">/);
  assert.match(html, /guide-keyword-tr/);
  const {ctx, api} = loadDemo();
  api.demoEnter();
  assert.match(ctx.viewed.markup, /語言輔助/);
  assert.match(ctx.viewed.markup, /英文翻譯/);
  const off = api.demoPanelHTML({...api.demoFresh(), stage: 0, tr: false});
  const on = api.demoPanelHTML({...api.demoFresh(), stage: 0, tr: true, trMode:'full'});
  assert.match(off, /你週末想去哪裡？/);
  assert.match(off, /demo-vocab-hl classroom-aid-word">週末<\/mark>[\s\S]*demo-vocab-hl classroom-aid-word">出門<\/mark>/);
  assert.match(off, /classroom-aid-full-tr demo-aid-en" data-aid="tr" data-aid-mode="full" lang="en" hidden/);
  assert.match(on, /Where do you want to go this weekend\?/);
  assert.match(on, /Where do you want to go this weekend\? Will you go out\?/);
  assert.doesNotMatch(on, /classroom-aid-full-tr demo-aid-en" data-aid="tr" data-aid-mode="full" lang="en" hidden>Where do you want to go this weekend/);
  assert.match(on, /demo-vocab-hl/);
  assert.doesNotMatch(on, /本頁詞語：/);
  const study = api.demoPanelHTML({...api.demoFresh(), stage: 1, study: 'dialogue', tr: true});
  assert.match(study, /David, are you free this weekend\?/);
  const exam = api.demoPanelHTML({...api.demoFresh(), stage: 2, examPhase: 'item', examAt: 0, tr: true});
  assert.match(exam, /他們最後決定哪一天去爬山？/);
  assert.doesNotMatch(exam, /Which day did they finally decide to go hiking\?/);
  assert.doesNotMatch(exam, /demo-aid-en/);
  const analysis = api.demoPanelHTML({...api.demoFresh(), stage: 3});
  assert.match(analysis, /TBCL 學習分析/);
  assert.match(analysis, /臺灣華語文能力基準 TBCL/);
  assert.match(analysis, /本課 TBCL 詞彙分級分布/);
  assert.match(analysis, /四大能力與 Can-do 達標分析/);
  assert.match(analysis, /詞彙複現熱圖/);
  assert.match(analysis, /語法點複現熱圖/);
  const wordEvidence=api.demoPanelHTML({...api.demoFresh(),stage:3,tbclRecurrence:'w-0-slides'});
  assert.match(wordEvidence,/素材線索[\s\S]*簡報第[\s\S]*爬山/);
  const grammarEvidence=api.demoPanelHTML({...api.demoFresh(),stage:3,tbclRecurrence:'g-1-exam'});
  assert.match(grammarEvidence,/素材線索[\s\S]*評量第[\s\S]*還是/);
  const guide = api.demoPanelHTML({...api.demoFresh(), stage: 4, guideView: 'idea'});
  assert.match(guide, /設計理念與使用說明/);
  assert.match(guide, /教・學・評・析/);
  const howto = api.demoPanelHTML({...api.demoFresh(), stage: 4, guideView: 'howto', guideUnit: 'deck'});
  assert.match(howto, /課堂投影簡報與任務卡帶課/);
  assert.match(howto, /<svg /);
  const result = api.demoPanelHTML({...api.demoFresh(), stage: 2, examPhase: 'result'});
  assert.match(result, /前往「TBCL 學習分析」查看達標診斷/);
  assert.deepEqual(ctx.calls, [], 'no backend, network or storage access');
});

// ---------------------------------------------------------------- P0-2
const FN = 'supabase/functions/';
const LIVE = {
  'ai': 11, 'huayu-assessment-tts': 3, 'huayu-azure-tts': 4, 'huayu-exam-batch': 11, 'huayu-fixed-accounts': 1,
  'huayu-launch': 6, 'huayu-materials': 3, 'huayu-seat-access': 6, 'huayu-slide-media': 5, 'huayu-tbcl': 7,
  'huayu-teaching-draft': 6, 'roster': 5, 'student-login': 5, 'tts': 4
};
const LEGACY = ['ai', 'tts', 'roster', 'student-login'];

test('P0-2 (3): synced Edge Functions exist with the expected structure', () => {
  const launch = read(FN + 'huayu-launch/index.ts');
  for (const k of ['function asCheck(', 'async function asDraft(', "const ORIGIN='https://chl-168.github.io'", 'Deno.serve(']) assert.ok(launch.includes(k), 'huayu-launch: ' + k);
  const exam = read(FN + 'huayu-exam-batch/index.ts');
  for (const k of ['function asB2Dialogue(', 'function asBatchCheck(', 'const numberedDialogue=', 'Deno.serve(']) assert.ok(exam.includes(k), 'huayu-exam-batch: ' + k);
  for (const f of ['huayu-materials', 'huayu-tbcl']) assert.match(read(FN + f + '/index.ts'), /Deno\.serve\(/);
  const ttsIndex = read(FN + 'huayu-assessment-tts/index.ts'), core = read(FN + 'huayu-assessment-tts/core.mjs');
  assert.ok(ttsIndex.includes("from './core.mjs'") && ttsIndex.includes('/v1/realtime/client_secrets'));
  assert.doesNotMatch(ttsIndex, /npm:ws@/, 'v3 no longer uses npm:ws');
  assert.match(core, /export\s+(?:function|const)\s+makeHandler/);
  // Root copies stay byte-identical to the single source of truth during the transition.
  for (const f of ['huayu-tbcl', 'huayu-materials']) {
    assert.equal(readFileSync(here('../supabase/functions/' + f + '/index.ts'), 'utf8'), read(FN + f + '/index.ts'), 'root copy of ' + f + ' matches');
  }
  for (const slug of Object.keys(LIVE)) {
    const p = FN + slug + '/index.ts';
    if (LEGACY.includes(slug)) assert.equal(existsSync(here(p)), false, slug + ' is intentionally not in the source of truth');
    else { assert.ok(existsSync(here(p)), p); assertNoSecrets(p, read(p)); }
  }
  assertNoSecrets('core.mjs', core);
});

test('P0-2 (3): audit covers all 14 live functions and the legacy retirement checklist', () => {
  const doc = read('docs/P0-2_edge_functions_audit.md');
  for (const [slug, v] of Object.entries(LIVE)) assert.match(doc, new RegExp('^\\| ' + slug + ' \\| v' + v + ' \\|', 'm'), slug + ' v' + v);
  assert.match(doc, /單一真相來源/);
  assert.match(doc, /兩個 `core\.mjs` 的 `name` 相同、內容逐字相同/);
  assert.match(doc, /\*\*沒有部署、沒有下架任何函式/);
  const checklist = doc.slice(doc.indexOf('## 6.'));
  assert.ok(checklist.length > 200, 'retirement checklist section');
  assert.match(checklist, /\| 項目 \| ai \| tts \| roster \| student-login \|/);
  assert.match(checklist, /建宏核准/);
  for (const slug of LEGACY) assert.match(doc, new RegExp('^\\| ' + slug + ' \\| v\\d+ \\| (?:true|false) \\| 是 \\| 是 \\|', 'm'), slug + ' scan row');
  assert.match(doc, /\*\*0 筆\*\*。`launch\.html` 對 `ai`、`tts`、`roster`、`student-login` 為零引用/);
  assertNoSecrets('audit', doc);
});

test('P0-2 (3): launch.html has zero references to the four legacy functions', () => {
  const used = new Set([...html.matchAll(/\/functions\/v1\/([a-z0-9-]+)/g)].map(m => m[1]));
  for (const slug of LEGACY) assert.equal(used.has(slug), false, slug);
  // LIVE is the historical P0 audit; R94 introduces a separate explicitly reviewed gateway.
  const current = new Set([...Object.keys(LIVE).filter(slug=>!LEGACY.includes(slug)), 'huayu-class-seat']);
  for (const slug of used) assert.ok(current.has(slug), 'launch.html calls only current functions: ' + slug);
  assert.ok(used.has('huayu-class-seat'), 'R94 entry uses the class-seat gateway');
  const gateway = read(FN + 'huayu-class-seat/index.ts');
  assert.match(gateway, /Deno\.serve\(/);
  assertNoSecrets('class-seat gateway', gateway);
  assert.doesNotMatch(html, /functions\/v1\/['"]\s*\+|functions\/v1\/\$\{/, 'no dynamically built function paths');
});

// ---------------------------------------------------------------- P0-3
const sql = read('supabase/huayu_p0_revoke_anon_secdef.sql');
const lines = sql.split('\n');
const executable = lines.filter(l => !/^\s*--/.test(l)).join('\n');
const commented = lines.filter(l => /^\s*--/.test(l)).map(l => l.replace(/^\s*--\s?/, '')).join('\n');
const section = (from, to) => sql.slice(sql.indexOf(from), to ? sql.indexOf(to) : undefined);
const A = ['public.assignment_class(uuid)', 'public.handle_new_user()', 'public.is_teacher()', 'public.my_class_id()',
  'public.owns_class(uuid)', 'public.owns_lesson(uuid)', 'public.rls_auto_enable()', 'public.student_in_my_class(uuid)'];
const RLS = ['public.assignment_class(uuid)', 'public.is_teacher()', 'public.my_class_id()', 'public.owns_class(uuid)', 'public.owns_lesson(uuid)', 'public.student_in_my_class(uuid)'];
const B = ['public.huayu_suite_open(text)', 'public.huayu_suite_progress(text, text, integer, boolean, jsonb)',
  'public.huayu_winter_read(text, jsonb)', 'public.huayu_winter_track(text, text, integer, boolean, jsonb)'];

test('P0-3 (4): Section A executes exactly 8 exact-signature REVOKEs and keeps authenticated on RLS helpers', () => {
  const revokes = [...executable.matchAll(/^revoke execute on function (\S+(?:\([^)]*\))) from anon, public;$/gim)].map(m => m[1]);
  assert.deepEqual(revokes.sort(), A.slice().sort());
  assert.equal((executable.match(/\brevoke\b/gi) || []).length, 8, 'no other executable REVOKE');
  const grants = [...executable.matchAll(/^grant execute on function (\S+(?:\([^)]*\))) to authenticated, service_role;$/gim)].map(m => m[1]);
  assert.deepEqual(grants.sort(), RLS.slice().sort());
  assert.ok(executable.indexOf('grant execute') < executable.indexOf('revoke execute'), 'grant authenticated before revoking PUBLIC');
  assert.match(executable, /^begin;$/m); assert.match(executable, /^commit;$/m);
  for (const sig of A) assert.ok(executable.includes("'" + sig + "'"), 'existence guard covers ' + sig);
  assert.match(executable, /to_regprocedure\(sig\) is null/);
  assertNoSecrets('sql', sql);
});

test('P0-3 (4): Section B stays commented, Section C is never revoked', () => {
  for (const name of ['huayu_suite_open', 'huayu_suite_progress', 'huayu_winter_read', 'huayu_winter_track', 'huayu_launch_anonymous_poll_guest'])
    assert.equal(executable.includes(name), false, name + ' must not appear in executable SQL');
  const b = section('-- Section B', '-- Section C');
  for (const sig of B) assert.ok(b.includes('-- revoke execute on function ' + sig + ' from anon, public;'), 'commented B revoke: ' + sig);
  assert.match(b, /workspace\.html/); assert.match(b, /winter-class\.html/); assert.match(b, /建宏/);
  const c = section('-- Section C', '-- Post-apply');
  assert.match(c, /public\.huayu_launch_anonymous_poll_guest\(text, text, text, integer\)/);
  assert.match(c, /launch\.html:743/);
  assert.doesNotMatch(sql, /revoke[^;\n]*huayu_launch_anonymous_poll_guest/i, 'poll guest RPC is never revoked, even in comments');
});

test('P0-3 (4): read-only verification queries and full rollback are present as comments', () => {
  const pre = section('-- Pre-apply', '-- Section A'), post = section('-- Post-apply', '-- Rollback');
  for (const block of [pre, post]) {
    assert.match(block, /-- select p\.oid::regprocedure/);
    assert.match(block, /has_function_privilege\('anon', p\.oid, 'EXECUTE'\)/);
    assert.match(block, /has_function_privilege\('authenticated', p\.oid, 'EXECUTE'\)/);
    assert.doesNotMatch(block.split('\n').filter(l => l.trim() && !/^\s*--/.test(l)).join(''), /\S/, 'verification is comment-only');
  }
  for (const sig of [...A, ...B]) assert.ok(pre.includes("'" + sig + "'::regprocedure"), 'pre-check ' + sig);
  const rollback = section('-- Rollback');
  for (const sig of A) assert.ok(rollback.includes('-- grant execute on function ' + sig + ' to public;'), 'rollback ' + sig);
  for (const sig of B) assert.ok(rollback.includes('-- grant execute on function ' + sig + ' to anon;'), 'rollback B ' + sig);
  assert.doesNotMatch(rollback.split('\n').filter(l => l.trim() && !/^\s*--/.test(l)).join(''), /\S/, 'rollback is comment-only');
  assert.ok(commented.length > 0);
});
