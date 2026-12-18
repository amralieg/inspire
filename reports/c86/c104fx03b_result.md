# c104fx03b: CI red on backend suite

Counts. Before (3 files personReads, tabNames, reqAud01dValueGoldens, measured): 12 pass, 5 fail. After (same 3 files): 16 pass, 1 fail. Full backend suite after: 4780 tests, 4775 pass, 2 fail (the must-exclude test below; the installer Python test fails only because pytest is not installed on this builder, an environment gap, not a code failure). Full-suite count before was not run (about 15 min); the 4 fixed tests are the difference.

a stale golden is caught: one changed amount makes check mode fail | PASS | root cause: committed value_case_plan_fixtures.json older than the generator (assumed flag, facts block); regenerated | app/shared/value_case_plan_fixtures.json
the generator in check mode finds the committed goldens current | PASS | same root cause and fix as above
no text in the App, its backend or its scripts names a tab that no longer exists | PASS | root cause: two walk-script header comments said "Results page" / "Get Started"; reworded to Review page; also the matchRoutes comment | app/scripts/live_walk/walk444.mjs, walk489.mjs, app/backend/lib/matchRoutes.js
a strategy or use case file the App cannot read refuses the run, and one the App can read lets it start | PASS | root cause: the file refusal built GRANT statements from a workspace path (a path is not a catalog); file refusals now carry no grants; closing grep: unreadableRefusal has 2 callers, both table refusals | app/backend/lib/ucReads.js
a run skips a chosen table the App cannot read ... (must-exclude) | BLOCKED | the test pins the old wording "You can't read 1 source table; ask the owner for SELECT" and an exact body without permissions/request; the product now answers the Request Access copy with grants since REQ-826/REQ-1454 (commit 55b456185, 17 Dec, newer than the test's 13 Dec wording commit), and req826RequestAccessCopy.test.js asserts that copy and refuses the SELECT sentence. The test is stale against the owner decision; I did not edit it. Needs an owner-approved test update (error text and the permissions/request fields in personReads.test.js:165).

Lines: src +4/-2 (hand edits), generated golden +216/-67; tests +0/-0.
Pre-push: noCompanyNames 11 pass; notebook cmp equal; bundle script leaves no diff.
Created apps/jobs/dashboards: none.
BLOCKED must-exclude test in personReads.test.js is stale against REQ-826 wording; other four fixed at 141b233
