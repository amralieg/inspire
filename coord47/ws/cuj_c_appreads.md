# WS-CUJ-C appreads: C47-CUJ-C-F13 (builder appreads)

Verdict: DEFECT, not decided behaviour. No decided test pins a 4xx for an unreadable App permission list.
- Only 4xx tests of app-reads: appReads.test.js:372 (403 when the App cannot read its tracking table, REQ-267) and appReads.test.js:379 (404/500 reading the App itself via GET /apps). Neither covers GET /permissions/apps (audienceOf, sourceAccess.js:265).
- Why Build asks about inspire-c47-bakery-commerce: record.mode === 'user' (user-authorization App) makes appReads read who may open the App (sourceAccess.js:322); the App is the one recorded in the c47c_run1 build record (its own App for that use case). The walk person is not its manager, so GET permissions returned 403. It is not a merge target or sibling.

| Id | Item | Branch | SHA | Status | Evidence |
|---|---|---|---|---|---|
| C47-CUJ-C-F13 | app-reads answers 200 state unknown with plain text on 403 (5xx stays error); Build card "The App access could not be checked" | lane/c47_cujc_appreads | a521fe0f1 | DONE | below |

REQ: REQ-267 (no console error/500 from app-reads), REQ-131 (plain words).
Fail-first tip: lane/c47_cujc_appreads_failfirst b244fea0c (tests only; the earlier commit 21907d481 on that branch wrongly held the backend src, restored by b244fea0c; the lane tip includes 21907d481 as is).
- fail-before backend run 417415793475248 (4 shard-3 crash rc=90 aside): `✖ a check answers 200 state unknown when the person cannot read who may open the App, and keeps a 5xx as an error`
- fail-before ui run 860209267922318: `✖ a person who cannot read who may open the App sees a plain unknown note and no console error`
- pass-after ui run 338329195545205 userAppReads.ui.test.mjs: TERMINATED SUCCESS
- pass-after backend run 840898508750356: that test absent from failures; 0 new failures vs integ31_10c97ed1_backend_fails.txt (comm of names).
Src +17 -6 (4 files).
