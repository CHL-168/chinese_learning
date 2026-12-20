import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.HUAYU_TEST_CHROMIUM || process.env.CHROMIUM || '/usr/bin/google-chrome';
const env = {...process.env, HUAYU_TEST_CHROMIUM: chrome, CHROMIUM: chrome, HUAYU_CHROME: chrome, TBCL_INDEX: process.env.TBCL_INDEX || join(root, 'data/tbcl-2026-index.json')};
const tests = readdirSync(join(root, 'tests')).filter(name => /\.(cjs|mjs|js)$/.test(name) && name !== 'run-all.mjs').sort();
const assessment = [
  'ops/assessment-principles-edge.test.mjs',
  'ops/assessment-recovery-dec20.test.mjs'
];
const files = [...assessment, ...tests.map(name => 'tests/' + name)];
const failed = [];

for (const file of files) {
  const nodeTest = file.endsWith('.mjs') || file.includes('.test.');
  const args = nodeTest ? ['--test', file] : [file];
  console.log('\n==>', args.join(' '));
  const result = spawnSync(process.execPath, args, {cwd: root, env, stdio: 'inherit'});
  if (result.status !== 0) failed.push(file);
}

if (failed.length) {
  console.error('\nFAILED (' + failed.length + '): ' + failed.join(', '));
  process.exit(1);
}
console.log('\nPASS: ' + files.length + ' huayu-tongtongtong test files.');
