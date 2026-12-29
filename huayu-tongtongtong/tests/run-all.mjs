import {spawnSync} from 'node:child_process';
import {existsSync, readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let playwright, pdfjsDir;
try {
  playwright = require('playwright');
  require('@electric-sql/pglite');
  pdfjsDir = dirname(require.resolve('pdfjs-dist/package.json'));
} catch (err) {
  console.error('TEST ENVIRONMENT NOT READY: run npm ci --ignore-scripts before evaluating regression failures.', err.message);
  process.exit(2);
}
const explicit = process.env.HUAYU_TEST_CHROMIUM || process.env.CHROMIUM || process.env.HUAYU_CHROME;
const candidates = explicit ? [explicit] : [playwright.chromium.executablePath(), '/usr/bin/google-chrome', '/usr/bin/chromium'];
const chrome = candidates.find(path => existsSync(path) &&
  spawnSync(path, ['--version'], {stdio:'ignore', timeout:8000}).status === 0);
if (!chrome) {
  console.error('TEST ENVIRONMENT NOT READY: install Chromium with npx playwright install chromium or set HUAYU_TEST_CHROMIUM to a working executable.');
  process.exit(2);
}
console.log('Browser and database prerequisites available. Running test files; file counts are not individual assertion counts.');
const env = {...process.env, HUAYU_TEST_CHROMIUM: chrome, CHROMIUM: chrome, HUAYU_CHROME: chrome, CHROMIUM_PATH: chrome, HUAYU_TEST_PDFJS_DIR: process.env.HUAYU_TEST_PDFJS_DIR || pdfjsDir, TBCL_INDEX: process.env.TBCL_INDEX || join(root, 'data/tbcl-2026-index.json')};
const tests = readdirSync(join(root, 'tests')).filter(name => /\.(cjs|mjs|js)$/.test(name) && name !== 'run-all.mjs').sort();
const assessment = [
  'ops/assessment-principles-edge.test.mjs',
  'ops/assessment-recovery-dec20.test.mjs'
];
const dec23 = [
  'class-release-multiclass.cjs', 'deck-snapshot-r94.mjs', 'deck-workflow-r94.cjs', 'class-seat-portal.mjs', 'class-seat-edge.mjs', 'class-seat-portal-browser.cjs', 'persistent-deck-sharing.mjs', 'persistent-deck-sharing-ui.cjs', 'slide-review-save.cjs', 'slide-storage-ui.cjs',
  'dec23-source-acceptance.cjs', 'source-reader-zones.test.mjs', 'dec23-pacing-confirmation.cjs', 'material-course-authoring.test.cjs', 'prep-draft-source-restore.cjs', 'material-draft-entry.cjs', 'material-copy-r96.cjs', 'prep-teacher-sequence-ui.cjs', 'r98-teacher-ux.cjs',
  'pedagogy-recurrence.test.cjs', 'history-dashboard-browser.cjs', 'study-full-course-batch.cjs', 'prep-batch-safety.cjs', 'study-modular-browser.cjs',
  'activity-media-storage.mjs', 'activity-media-author.cjs', 'activity-media-client.cjs', 'assessment-video-browser.cjs', 'assessment-listening-cue.cjs', 'assessment-audio-owner.cjs', 'assessment-pagehide.cjs',
  'study-audio-editor.test.cjs', 'study-learning-progress.test.cjs',
  // Code-only release: generic synthetic R6/R8 checks and the existing legacy public demo.
  // Full private teaching-material/asset conformance is evaluated separately; it is not included here.
  'study-r6-learning.cjs', 'study-depth-synthetic.cjs', 'study-single-depth-browser.cjs', 'r6-split-playback.cjs', 'study-demo-attribution.cjs', 'study-unit-r6-sql.cjs', 'teacher-rate-policy.cjs', 'r8-media-batch.cjs', 'material-source-attribution-r8.mjs', 'material-source-attribution-browser-r8.cjs',
  'r98-learner-locale.cjs', 'r100-learner-compact.cjs', 'private-activity-draft-limit.cjs', 'study-learning-browser.cjs', 'study-journey.cjs', 'study-microlearning-ui.cjs', 'study-pedagogy-cycle.cjs', 'study-pedagogy-media.mjs', 'study-next-day.cjs', 'study-submission-recovery.cjs',
  'operation-toast-browser.cjs', 'shared-responsiveness.cjs',
  'exam-student-quick-preview.cjs', 'assessment-experience-dec26.cjs', 'assessment-formal-oral-dec26.cjs', 'dec26-classroom-projection.cjs', 'projection-library-navigation.cjs', 'dec26-r2-material-conformance.cjs', 'lesson-blueprint.test.mjs', 'classroom-3p-edge.test.mjs', 'classroom-method-browser.cjs', 'r2-vocabulary-content.cjs', 'dec26-r2-formtext-content.cjs', 'study-dec26-ux.cjs', 'study-r98-review.cjs', 'public-b1-warmup-art.cjs', 'slide-image-quota-edge.mjs', 'formal-slide-upgrade-ui.cjs', 'slide-keyword-fixed-ui.cjs', 'web-slide-skill-v2-ui.cjs', 'slide-english-repair.cjs', 'slide-english-repair-browser.cjs', 'guest-demo-upgrade-ui.cjs', 'public-b1-demo.cjs', 'public-b1-guide-copy.cjs', 'login-layout.cjs', 'design-principles-visual.cjs', 'guide-feature-demo.cjs', 'classroom-slide-layout.test.mjs',
  'classroom-choice-reports.cjs', 'classroom-projection-question.cjs', 'ai-generation-errors.cjs', 'assessment-openai-ui.cjs', 'assessment-trial-review.test.mjs', 'assessment-result-history-ui.cjs', 'quick-paper-ui.cjs', 'band-b-single-question-batch.cjs', 'tbcl4-pdf-flow.cjs', 'source-lesson.cjs', 'practice-lesson.cjs', 'slide-resume.test.cjs', 'generation-workbench.cjs',
  'whole-paper-forward.mjs', 'whole-paper-teacher.cjs', 'whole-paper-learner-ui.cjs', 'classic-group-teacher-ui.cjs', 'timed-assessment-ui.cjs', 'timed-review-release-ui.cjs', 'whole-review-release-ui.cjs', 'study-draft-edge.test.mjs', 'learner-course-home.mjs', 'learner-course-home-ui.test.cjs'
];
const files = [...(process.argv.includes('--dec23') ? dec23.map(name => 'tests/' + name) : [...assessment, ...tests.map(name => 'tests/' + name)]), 'site-ui-language.test.cjs'];
const failed = [];

for (const file of files) {
  const nodeTest = file.endsWith('.mjs') || file.includes('.test.');
  const args = nodeTest ? ['--test', file] : [file];
  console.log('\n==>', args.join(' '));
  const result = spawnSync(process.execPath, args, {cwd: root, env, stdio: 'inherit'});
  if (result.status !== 0) failed.push(file);
}

if (failed.length) {
  console.error('\nFAIL: ' + (files.length-failed.length) + '/' + files.length + ' test files passed; ' + failed.length + ' failed.');
  console.error('FAILED FILES: ' + failed.join(', '));
  process.exit(1);
}
console.log('\nPASS: ' + files.length + ' huayu-tongtongtong test files.');
