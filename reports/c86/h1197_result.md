# h1197 REQ-1197
Newest earlier attempt: xreq1197 (DONE e950f4e23 on scratch/c98_xreq1197), which was NOT on origin/dev (dc1836acb). Product fixes for REQ-004 (1e417f4e5) and REQ-022 (2b91683c7, 2279474fc, 6288b868d, bdb28e583) are already on dev; the remaining defect was the B06 walker row demanding Dashboard and Alert when the build header lists only Genie Agents and Apps as delivered.
Step 2: cherry-picked e950f4e23 onto origin/dev (app/scripts/live_walk/mvpChecks.mjs deliveredAssets); conflict in test/mvpChecks.test.mjs resolved by keeping both tests (the dev B05 REQ-1170 test and the B06 REQ-1197 test). No assertion changed.
Fail-first (app/scripts/live_walk/test/mvpChecks.test.mjs): with dev's mvpChecks.mjs 19 pass 1 fail (B06 test); with the fix 20 pass 0 fail. noCompanyNames 11 pass; notebook cmp clean.
Lines: src +10 -1, tests +6 -0.
REQ-1197 FIXED scratch/c98_h1197 (sha below in DONE line) B06 walker defect fixed by fail-first test; ready to merge. NOT proven live: B06 on an installed build.
REQ-004 NOT-WALKABLE no walk row opens the Measure editor on a built MVP; adding one needs a fresh install, Discover and MVP build (hours of runs), none submitted here. Product fix on dev: req004MoneyFieldsVisible.ui.test.mjs
REQ-022 NOT-WALKABLE no walk row reads the MVP scope on a built MVP; same prerequisite. Product fix on dev: 2b91683c7 and its gate test
NOT worked on: the two new walk rows and any install. D-33: this session created no App, job, alert, dashboard or Genie space; nothing to delete.
DONE cfedb3e1b
