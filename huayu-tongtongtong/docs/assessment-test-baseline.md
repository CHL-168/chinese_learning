# 評量回歸基線

Requires Node 24.24.0. From this directory: `npm ci --ignore-scripts && npm run test:assessment`. CI uses the same command. The lock is intentionally dependency-free; these tests do not need a browser or production credentials.

| Cases | Scope |
|---|---|
| assessment-principles-edge, assessment-recovery-dec20 | Evidence, distractors, oral recovery and B2 dialogue validators from source transforms; not deployed Edge/provider verification |
| assessment-author-review, assessment-dialogue-authoring | Teacher preview rules and voice-role classification |
| listening-evidence, paper-cloze-recovery, cross-material-review | Stale audio/key review, grouped blank integrity, exact 50-item counts and preservation |

Separate environments: `whole-paper-teacher.cjs`, `whole-paper-microphone.cjs`, `activity-media-exam-browser.cjs`, `quick-paper-ui.cjs` need Playwright/Chromium and are not claimed by this baseline. Storage/migration tests need PostgreSQL/PGlite and are outside it, as are hosted Safari, real synthesis, delivery and student submission. A Node baseline failure is a code/fixture failure if the pinned runtime is available; missing browser binaries or missing DB are separate environment blockers.

`assessment-audio-browser-probe.mjs` is in the Node gate: it stubs browser media events and does not exercise a real Chromium decoder. With Playwright and its matching Chromium installed, use `npm run test:assessment:browser` for the separately listed browser checks.
