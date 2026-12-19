# mtrI merge train I (branch scratch/c98_mtrI, merge tip 6306434b0 on origin/dev d3e8b1a94)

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
WAITING 50465866662 github-ci when the run completes, cite its backend and live_walk job conclusions in this file and set the last line to DONE a3eb5f4c0
