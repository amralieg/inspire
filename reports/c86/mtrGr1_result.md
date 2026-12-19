# mtrG: merge train G (scratch/c98_mtrG, built on origin/dev d3e8b1a94)

Code tip (all merges, checks and the serverless proof target it): 696a69b309ef0481d6e1b63e755900190156395d

## Per branch
- c98_a1471pre (REQ-1471 serverless_ci node fix): MERGED (clean). Test: test_serverless_ci.py.
- c98_a1473ucr1 (REQ-1473 outcome gates): SKIPPED, its own tests go red after the merge. Dev already holds `implement_value_formula_problems` (REQ-1470) with a stricter check and a different message; the branch's class-2 tests (4 of 27 in test_req1473_outcome.py) fail against it. Classes 1 (not_applicable denominator) and 3 (prior-window frame) were not red, but the branch cannot be merged without editing its assertions, which the brief forbids. Merge was reverted. Needs a re-brief that drops class 2 and keeps dev's REQ-1470 check.
- c98_c104w09sr7 (REQ-1394, REQ-431, REQ-469, REQ-515, REQ-468; rows FAIL or BLOCKED, code-free DONE): MERGED PARTIAL. Taken: results-folder CAN_MANAGE grant (submit_walk.py grant_body, fixture.mjs ownRunFolder, walkFolderGrant test, test_submit_walk). Not taken: the branch's lifecycle.mjs and lifecyclePlan.mjs hunks, SUPERSEDED by dev REQ-800 (launchBody, followLaunch, firstUseCaseId, ownSession). lifecycle.mjs on dev now also calls ownRunFolder, as walkFolderGrant.test requires (commit "test: merge train G, lifecycle walk uses its own run folder").
- c98_c104w100r2c1r2 (REQ-595b/c/d walks): MERGED (clean; walk scripts).
- c98_c104w107r2 (REQ-AUD-12 walk): MERGED (clean; walk script, dev already holds the feature).
- c98_c104w108r2 (REQ-AUD-16, REQ-AUD-17): MERGED PARTIAL. Taken: CLAUDE.md ETA rule (REQ-AUD-17) with its own new test. Dropped: the hunk that rewrote the assertions of dev's existing REQ-AUD-16 test; dev's test and rule text kept.
- c98_c104w109r3 (REQ-AUD-18, 19, 20): MERGED (clean; CLAUDE.md 11.x rules, processRules test).
- c98_c104w33c1r7 (REQ-300, REQ-079, REQ-398; result DONE with rows BLOCKED): MERGED (clean; walk300_408.mjs).
- c98_c104w49c1r7 (REQ-782): SKIPPED, its own test goes red. walk782.test.mjs fixture puts <tr> rows inside a <div>, the HTML parser drops them, the walker counts 0 adjustment rows (2 of 7 tests fail: must-pass at 1440x900 and 1280x800). Merge reverted. Walker only; REQ-782 row itself is BLOCKED in its result.
- c98_c104w50r5 (REQ-777, REQ-779 walks): MERGED (clean; walk777.mjs, walk779.mjs).
- c98_c104w52r2sc1r7 (REQ-1123, REQ-1124, REQ-812): MERGED PARTIAL. Its ValueMap.jsx / valueMapTags.js change is already on dev in substance (merged result identical to dev for app/frontend/src). Dist took dev's side; npm run build leaves no diff. Dev's REQ-806 test kept (branch side deleted it). Taken: walk1124.mjs, mvp.mjs, evidence.
- c98_c104w54sr2c1r3 (REQ-603, 605, 609, 614): MERGED PARTIAL. journey.mjs conflict resolved by keeping both: the REQ-603 row is added before dev's W05_links row. walk605.mjs and walk609.mjs taken.

Duplicates: none of the 12 serve the same REQ; no SUPERSEDED-BY between branches.
Rows served are walkers, rules and the CI script; no hunk serving only a Medium/Low row was identified (ledger severities not in the repo; walker-only hunks carry no product behaviour).

## Checks on the tip
- `node scripts/bundle-agent-notebook.mjs` (from app/): empty diff. embed.py check: pins match. gen_notebooks.py check: current.
- Both dbx_inspire_ai_agent.ipynb copies: cmp identical, 5,850,802 B each (under 6,000,000), 3 cells, every code cell passes ast.parse.
- npm run build in app/frontend: rc 0, no diff (no frontend src change vs dev).

## Raw pass counts (local, tip)
- app/agent/tests/test_serverless_ci.py: 30 passed
- app/scripts/live_walk/test/test_submit_walk.py: 7 passed
- app/backend/test/processRules.test.js: 4 pass, 0 fail
- app/backend/test/repoLedger.test.js: 4 pass, 0 fail
- app/backend/test/noCompanyNames.test.js: 11 pass, 0 fail
- app/scripts/live_walk/test/walkFolderGrant.test.mjs: 7 pass, 0 fail
- app/scripts/live_walk/test/lifecyclePlan.test.mjs: 24 pass, 0 fail
- (reverted branches) test_req1473_outcome.py: 4 failed, 60 passed across the three files before the revert; walk782.test.mjs: 5 pass, 2 fail before the revert.

## Failures also red on dev
None found. The only failures were the two reverted branches' own tests (not on dev).

## Serverless proof
- py suite on my-aws (my-gcp not used: CI hold bars py runs there; my-adp never): run 123612077960624, files test_serverless_ci.py and test_submit_walk.py, expect 37 passed.
- backend suite: NOT submitted. SERVERLESS CI HOLD (D-G13-14) bars new node-suite runs on every profile until REQ-1471 node fix is on dev. No GitHub CI run exists for scratch/* branches (gh run list on the branch returned none), so the node suites are proven locally only (counts above); the coordinator's full CI covers the rest.

## D-33
Created no App, job, alert, dashboard or Genie space. Local only: venv and node_modules in /tmp and the clone (not committed).


## mtrGr1 continuation
- Run 123612077960624 (my-aws, py): TERMINATED SUCCESS, but it collected only app/agent/tests/test_serverless_ci.py: 30 passed (not the 37 expected; test_submit_walk.py's 7 were not in that run). A follow-up serverless run was attempted and refused: serverless_ci.py --suite py looks only under app/agent/tests, so test_submit_walk.py (7 passed locally, see above) cannot run serverless. Serverless proof is therefore 30 passed for test_serverless_ci.py; the 37 expected was not reachable.
- D-33: mtrGr1 created no App, job, alert, dashboard or Genie space.


DONE 696a69b309ef0481d6e1b63e755900190156395d
