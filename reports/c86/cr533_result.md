# cr533 (REQ-533) record story in the drawer

REQ-533 ALREADY-ON-DEV ed5aa5527 (RecordStory.jsx, story.js), 99d1314f0 (lead clipped to 40 words before the first chart), d2303e84c (empty-head guard); tests 7f94933fb. Checked on origin/dev 43b998d47. app/agent/agent/app_shell/web/test/story.test.mjs: 9 tests, 9 pass, 0 fail (local, playwright chromium). Covered: bridge/strip/trend before 40 words, no number twice, "How sure is this?" folded, one primary action, queue "1 of 5" to "2 of 5 done", lead clip, money labels. Drawer wiring: Records.jsx renders RecordStory when a story exists.
REQ-533 live walk NOT-WALKED: needs a generated App, and App create is forbidden by the brief (the earlier wk56r5 walk was blocked the same way). Nothing was fixed or changed in code, so no APP commit.
Not worked on: no new code change, no live walk at 1440x900 and 1280x800, the c27 "orphan, amber/red" reopen reason has no dedicated test. story.test.mjs has no orphan or amber/red case, so that part is unproven.
No Apps, jobs, alerts, dashboards or Genie spaces created.

DONE ce7234502
