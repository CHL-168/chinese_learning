'use strict';
// From huayu-tongtongtong/: install @electric-sql/pglite in a disposable
// local dev workspace, then run node --test tests/study-migration-order.cjs.
// HUAYU_PGLITE_PATH can name an existing PGlite module outside the repo.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { PGlite } = require(process.env.HUAYU_PGLITE_PATH || '@electric-sql/pglite');
const names = {
  1: 'huayu_study_guide_phase1.sql',
  2: 'huayu_study_audio_snapshot_phase2.sql',
  4: 'huayu_study_media_phase4.sql',
};
const signature = 'public.huayu_launch_study_media(text,integer)';

test('older scripts cannot replace the installed study-media contract', async () => {
  const db = await PGlite.create();
  try {
    // These stubs only allow function creation. No service is contacted and
    // this does not test media reads, permissions, or full schema migration.
    await db.exec(`
      CREATE ROLE anon;
      CREATE ROLE authenticated;
      CREATE SCHEMA huayu_launch;
      CREATE TABLE huayu_launch.links(id uuid);
      CREATE TABLE huayu_launch.lesson_snapshots(unit uuid);
    `);
    const apply = phase => db.exec(fs.readFileSync(path.join(__dirname, '..', 'supabase', names[phase]), 'utf8'));
    const definition = async () => (await db.query('SELECT pg_get_functiondef(to_regprocedure($1)) AS definition', [signature])).rows[0].definition;
    const rejected = async phase => {
      const before = await definition();
      await assert.rejects(apply(phase), { code: '55000', message: new RegExp('phase ' + phase + ' would overwrite') });
      await db.exec('ROLLBACK');
      assert.equal(await definition(), before);
    };
    await apply(1);
    await apply(1); // Rerunning the current phase is allowed.
    assert.doesNotMatch(await definition(), /'reference_playlist'/);
    await apply(2);
    await apply(2);
    assert.match(await definition(), /'reference_playlist'/);
    assert.doesNotMatch(await definition(), /'record_seconds'/);
    await rejected(1);
    await apply(4);
    await apply(4);
    assert.match(await definition(), /'record_seconds'/);
    await rejected(1);
    await rejected(2);
  } finally {
    await db.close();
  }
});
