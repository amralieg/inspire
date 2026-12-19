# xreq1197 REQ-1197
Carried from q1197r7: REQ-1197 is walk-only; origin/dev already carries the product fixes for REQ-004 (1e417f4e5) and REQ-022 (2b91683c7, 2279474fc, 6288b868d, bdb28e583). Remaining defect was the walker: B06 demanded Dashboard and Alert although the build header said "2 Genie Agents, 2 Apps delivered".
Fix (app/scripts/live_walk/mvpChecks.mjs): mvpAssetsGreen asks only for the assets the header lists as delivered (new deliveredAssets). Fail-first test in test/mvpChecks.test.mjs: 18 pass 1 fail before, 19 pass after. Existing assertions unchanged. noCompanyNames test 11 pass; notebook cmp clean.
Lines: src +10 -1, tests +6 -0.
REQ-1197 FIXED scratch/c98_xreq1197 (sha below) B06 walker defect fixed by test; live re-walk of B06 plus REQ-004 and REQ-022 rows not yet run
