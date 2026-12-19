# cr535 (REQ-535 Ask Genie layout and guided answer)

REQ-535 ALREADY-ON-DEV fa8b7994e (tip checked: 4490d0130). Layout and guided-answer commits on dev: a13ee2ce9, 07aea5c4b, 5bcbe6d2b, fa8b7994e.
Tests on 4490d0130, built with vite, Chromium via Playwright: test/genieLayout.test.mjs, test/guide.test.mjs, test/req535Column.test.mjs: 17 tests, 17 pass, 0 fail.
- Column <= 780px with input on the same centre line at 1440 and 2000px: PASS (genieLayout, 2 tests); no stylesheet cap above 780px: PASS (req535Column).
- One info chip, "Not recorded" hidden: PASS (genieLayout, 2 tests).
- Question field and Send button on the answer column edges at 1440px: PASS; red on fa8b7994e^ src (1 fail, 5 pass), green on dev.
- Five guided steps (Look, What you see, What it means, Do this, Then check) and Genie-only mode gating of actions: PASS (guide.test, 9 tests).
- noCompanyNames.test.js: pass.
No app or agent change was needed, so there is no APP commit. NOT-WALKED live (not required). No Apps, jobs, alerts, dashboards or Genie spaces created.
Not covered: the serverless full CI run (coordinator runs it); no green GitHub CI run exists for a dev commit containing fa8b7994e in the last 60 runs.

DONE 79a952dec
