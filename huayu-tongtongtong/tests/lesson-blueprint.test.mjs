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
  const end = script.indexOf('function pppStudentTitle');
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
    '\n;({pppBlueprint,normalizedSlides,lessonPlanSlots,lessonModuleGroups,slideModuleId,slidePppStage})', ctx);
  return vm.runInContext('({pppBlueprint,normalizedSlides,lessonPlanSlots,lessonModuleGroups,slideModuleId,slidePppStage})', ctx);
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

test('legacy slides without phaseId still group by readable labels', () => {
  const api = loadFns();
  assert.equal(api.slideModuleId({phase: '情境詞彙・練習'}), 'lex');
  assert.equal(api.slidePppStage({phase: '句型與構式・產出'}), '產出');
  assert.equal(api.slideModuleId({title: '今天學會了什麼？', phase: '回顧'}), 'cando');
});
