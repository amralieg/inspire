# mtrIr2 (continues mtrIr1, mtrI): merge train I (branch scratch/c98_mtrI, merge tip 6306434b0 on origin/dev d3e8b1a94)

Severity rule used: ledger rows marked Urgent/Important count as High; REQ-0844 is recorded OPEN (Low), so it is not merged. Branch reports/ folders were left out of the merge (dev keeps its own reports/).

fixci011r26 SKIPPED conflicts with divergent dev implementations, cannot resolve without guessing intent: app_shell.b64, three notebooks, inspire_lib.py, backend/lib/ucReads.js, ledger.md and about 90 frontend dist files (rename/rename); its own last CI run ended failure (REQ-003 REQ-570 REQ-806 REQ-765 REQ-620 and others)
kreq067 MERGED (REQ-067, REQ-103 note)
mtrBr1 MERGED (carries train B: REQ-434 REQ-471 REQ-474 REQ-476 REQ-529 REQ-AUD-16; CI runner fixes REQ-418 REQ-092 walkers' tests)
q0844 SKIPPED row is Low (REQ-0844 OPEN Low in the ledger) and server.js conflicts with dev (REQ-0844)
q0847 SUPERSEDED-BY q0847n (older, same REQ-0847)
q0847n SUPERSEDED-BY dev 4e0925c14 (REQ-0847 leak gate: dev already holds OWNER, SCRATCH_PERSON and app-<6> patterns; merging conflicts in ledger_publish.py and ledger.md, same intent)
q089r4 SKIPPED add/add conflict in live_walk/walk089.mjs, dev already has a different REQ-089 walker (REQ-089)
q091r4 SKIPPED add/add conflict in walk091.mjs and walk091.test.mjs; its own REQ-091 row is FAIL (REQ-091)
q092r2 SKIPPED add/add conflict in walk092.mjs; its own REQ-092 row is FAIL (REQ-092 REQ-506)
q1124g7r3 MERGED (REQ-1124; both added tests kept in test_serverless_ci.py, the only conflict, two independent tests at the same spot)
q1170m SKIPPED conflict in backend/lib/sourceAccess.js: dev already holds the REQ-803/REQ-418 listedInfo implementation (REQ-1170 REQ-803 REQ-418)
q1170r11 SKIPPED conflicts in journey.mjs, walkpick.mjs and walkpick.test.mjs with dev's own walker changes; 15 of its 16 commits are already on dev (REQ-1170); newest-branch rule also favours q1170m, which is itself skipped

## Checks on the tip
- bundle-agent-notebook.mjs leaves no diff; both notebook copies cmp-identical, 5,850,802 B each (under 6,000,000); every cell passes ast.parse (3 cells).
- Embed check (python3 agent/app_shell/embed.py check --build, from app/agent): "generated notebooks current / app_shell.b64 and the notebook pins match the repo". No frontend source change in the merged branches, so no dist rebuild.

## Raw pass counts (local)
- backend/test/noCompanyNames.test.js + valueCasePlan.test.js (node --test): tests 30, pass 30, fail 0
- live_walk/test/walk434.test.mjs + walkvalueinputs.test.mjs: tests 7, pass 7, fail 0
- agent/tests/test_serverless_ci.py (pytest): 28 passed
- valueDriversCalc.js has no test file of its own; it is covered by valueCasePlan.test.js.

## Failures also red on dev
None seen in the files above.

## Serverless proof
- py, my-aws, sha 6306434b04c869f968a874e78582f55ae01ca169, files test_serverless_ci.py: run 675619734209907 (submitted --no-wait). The brief names my-gcp, but the standing hold says Python runs on my-adp or my-aws only, never my-gcp, so my-aws was used.
- backend suite NOT submitted: SERVERLESS CI HOLD D-G13-14 (no node suite on any profile until the REQ-1471 node fix is on dev). Node suites are to be proven on GitHub CI for the pushed branch; no GitHub run existed for scratch/c98_mtrI when this was written.

Created assets: none (no App, job, alert, dashboard or Genie space). D-33 nothing to delete.
Not worked on: the eight skipped or superseded branches' rows; they need a rebase on current dev by their owners.

## Update (mtrIr1)
- Serverless py run 675619734209907 (my-aws, sha 6306434b0): TERMINATED:SUCCESS, junit: 28 passed in 1.52s, 0 failed (app/agent/tests/test_serverless_ci.py, collected 28).
- Node suites (backend, live_walk): serverless hold D-G13-14 still applies, none submitted. GitHub CI dispatched for scratch/c98_mtrI (tip a3eb5f4c0): run 50465866662 https://github.com/amralieg/inspire/actions/runs/50465866662, queued at 08:33Z behind other queued scratch runs; not yet started.
- Created assets: none (D-33 nothing to delete).

## Update (mtrIr2): GitHub CI run 50465866662 for scratch/c98_mtrI (tip a3eb5f4c0), completed FAILURE
Run https://github.com/amralieg/inspire/actions/runs/50465866662. Job conclusions:
- backend node suite: failure (fails: RC11K3-K00-01, REQ-529 Genie Code wording, kept-app-compute-stopped, every-route-recorded, and the installer SP/scopes/deploy-bundles tests)
- python unit 3/10, 4/10, 6/10, 7/10, 9/10: failure; python unit 0,1,2,5,8: success
- frontend unit suite 3/6: failure (test/liveWalkDryRun.test.mjs); 1,2,4,5,6 of 6: success
- frontend browser suite 2/4, 3/4, 4/4: failure; 1/4: cancelled
- notebook, size, embed and leak checks: failure at "leak scan against origin/main"; installer suite: success; app_shell web suite 1-4/4: success
- release gate: failure (aggregate of the above)
There is no job named live_walk in this workflow; the live_walk tests run inside frontend unit suite 3/6 (liveWalkDryRun).

Root cause: not the merge. The merge changes 12 files (none in frontend/, none an assertion edit). I ran the failing tests on the dev base d3e8b1a94 (git archive) and on this branch, same machine and venv:
- python (rc3_build_warnings, reports_catalog_literal, v130_outputs, v230_app_publish_honesty): 5 failed 49 passed on the base, 5 failed 49 passed on the branch, same 5 tests.
- node backend (inspireSetup, req529DatabricksAiWording, showcaseRoutes): 7 failed 13 passed on both, same tests; repoRoot.test.js 2 failed 2 passed on both; d2ScopeClassify.test.js 2 failed 17 passed on both (T-587-UI-04, T-602-01).
- live_walk dir (what liveWalkDryRun imports): base 338 tests 22 fail; branch 341 tests 22 fail, the same 22 files; the branch adds 3 tests, all pass.
- Leak scan: the CI scan diffs the tree against the CURRENT origin/dev and origin/main; dev has moved far past the base d3e8b1a94, so its 1022 hits are dev's newer lines read as additions, not lines of this train. The 12-file diff of the train against its base adds 0 lines with a user path (grep). The scan script is a repo secret, so I could not run it locally.
- Not reproduced locally: RC11K3-K00-01 (passes locally on both; a timing test, likely flaky on the runner) and frontend browser suites 2/4 to 4/4 (no node_modules here; the train touches no frontend file, so they cannot depend on it). The dev run at the same base (50464342612) was cancelled, so no GitHub baseline exists for them.
No product fix was made: nothing in the train caused these failures, and a fix would belong to dev's owners. Not worked on: the red tests above, which are red on dev itself, and the eight skipped branches.

Test files the train adds or changes, run on the branch: 30/30 (noCompanyNames, valueCasePlan), 7/7 (walk434, walkvalueinputs), 28 passed (test_serverless_ci, also serverless run 675619734209907 on my-aws, SUCCESS).
Created assets: none (D-33 nothing to delete). Local scratch only: /tmp/devbase and a venv under the work folder.
Proof is local plus a red GitHub run with failures identical to the base; it is not a green CI run.
DONE a3eb5f4c0
