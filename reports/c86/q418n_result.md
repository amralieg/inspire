# q418n result (REQ-418)
Step 1: dev 86ad7a2fa already carries the REQ-418 behaviour (identity step only when a source has a row filter or column mask, per-user under Advanced, Inspire and built Apps read as the App SP). Missing on dev: the native row filter / column mask detection fix 7907001f3 (abacRead saw only ABAC policies, so a table with SET ROW FILTER / SET MASK never showed the identity step) and the live walker walkq418.mjs. Both sit only on origin/scratch/c98_q418r12.
Step 2: this branch carries those app changes (cherry-picked from c98_q418r2..r10: sourceAccess.js fix, spIdentity.test.js extension, walkq418.mjs). Fail-first: backend/test/spIdentity.test.js 7 pass / 1 fail without the sourceAccess.js change, 8 pass / 0 fail with it. noCompanyNames 11/11, agent notebook cmp identical, bundle-agent-notebook leaves no diff. No UI change, no frontend build.
Live walk: not re-run on this branch. Same code was walked by q418r12 (run 233740326263843, my-aws, build 7907001f3, scratch App since deleted per D-33), 4 rows PASS with 0 console errors and 0 4xx/5xx; screenshots in /Workspace/Users/amr.ali@databricks.com/walks/q418r11_20261218T145312Z/shots/. This branch adds no code beyond those commits; the coordinator's serverless CI is the remaining gate.
REQ-418_plain_desktop PASS 1440x900 AI004UC003 identity step hidden (0 fieldsets, 0 radios); run 233740326263843, build 7907001f3
REQ-418_plain_laptop PASS 1280x800 AI004UC003 identity step hidden; run 233740326263843
REQ-418_policied_desktop PASS 1440x900 AI904UC002 identity step shown (1 fieldset, 2 radios, orders_pol); run 233740326263843
REQ-418_policied_laptop PASS 1280x800 AI904UC002 identity step shown; run 233740326263843
Created by this session: nothing (no App, job, alert, dashboard or Genie space).
Not worked: REQ-599 default for the hidden step stays 'user' (newer than REQ-418, pinned by decided tests).
DONE 91de93e9f
