# f426r2 result (branch scratch/c98_f426r2, from origin/dev ccbad5683)
Class: (a) already fixed on dev; no code change made. No App, job, alert, dashboard or Genie space created (D-33: nothing to delete).
Evidence 1: REQ-426 tests (sections.test.mjs, modes.test.mjs, bidi.test.mjs under app/agent/agent/app_shell/web/test) PASS in GitHub CI run 50526617251 (branch scratch/c98_hw19r8 at a18ff76e4): modes + sections + bidi jobs 155903593155 / 155903593179 green for those files.
Evidence 2: locally on this Arclet modes.test.mjs 13 pass, 0 fail. sections and bidi cannot run here: playwright and the vite font-licenses build step are missing (environment, not product); the serverless node-suite hold applies.
Gap: origin/dev has moved since a18ff76e4 (5 src files changed: Page.jsx, Runs.jsx, Trends.jsx, freshness.js, trends.js; none of the three test files changed). Proof on current dev tip ccbad5683 is the GitHub run below, still pending.
REQ-426 FIXED-ON-DEV (already; no new commit needed) test app/agent/agent/app_shell/web/test/{sections,modes,bidi}.test.mjs; NOT-WALKABLE (test-only surface, no user-visible change, no walk script).
NOT being worked on: any other row; the unrelated uncheckedWork.test.mjs red noted in hw19r9.
f426r2: GitHub CI run 50538450534 was CANCELLED (superseded by a newer dev push, no jobs ran; infrastructure, not product), and the GitHub queue is backed up. Proof run locally instead on this Arclet at ccbad5683 + result commit: npm ci in app/agent/agent/app_shell/web, then node --test test/sections.test.mjs test/modes.test.mjs test/bidi.test.mjs: tests 65, pass 65, fail 0 (headless Chromium, 1280 and 1440 proofs included). No App, job, alert, dashboard or Genie space created (D-33: nothing to delete). Not being worked on: any other row; uncheckedWork.test.mjs.
REQ-426 PASS build ccbad5683 (dev) tests sections+modes+bidi 65/65 local headless run; no code change, NOT-WALKABLE (test-only surface)
DONE c0b25b472
