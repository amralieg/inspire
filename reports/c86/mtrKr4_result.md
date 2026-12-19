mtrK merge train K on origin/dev d3e8b1a94. Merge tip efcedf0335a65e446875698b4070528d5c813ee8 (branch scratch/c98_mtrK). All 12 results ended DONE.
q470f1r3s MERGED REQ-470 (walker journey.mjs)
q471g7r2 MERGED REQ-471 (serverless_ci.py, runner, test_serverless_ci.py)
q473f5r2 MERGED REQ-473 (walk473.mjs)
q474f5r9 MERGED REQ-474 (walk474.mjs)
q476f5 SUPERSEDED-BY q476g7r4 REQ-476 (g7r4 carries its cherry-pick 82dacaaff; product fix already on dev)
q476g7r4 MERGED REQ-476 (walkvalueinputs.mjs + test; REQ-529 and REQ-AUD-16 are only cited, no hunk for them)
q479f5r2 SKIPPED REQ-479 conflict in app/scripts/live_walk/lifecycle.mjs: dev rewrote it around lifecyclePlan helpers (followLaunch, ownSession, sessionFinished); the branch replaces the same lines with walk479lib helpers; picking a side means guessing intent. Branch is walker-only, no product code (REQ-479 product fix is on dev 11e34dd62).
q479r12 SUPERSEDED-BY q479f5r2 REQ-479 (result says FIXED-ON-DEV, no product code); q479f5r2 itself is skipped, so no REQ-479 walker change is in this train
q481f1 MERGED REQ-481 REQ-609 (MonitorPage.jsx value disclaimer, req481MonitorDisclaimer.test.mjs, walk481.mjs)
q481f5r1 SUPERSEDED-BY q481f1 REQ-481
q481g7 SUPERSEDED-BY q481f1 REQ-481
q483f5 MERGED REQ-483 (sourceAccess.js appGrantees, appReadsUser.test.js)
Frontend dist rebuilt in the train (npm run build, commit in the merge): MonitorPage change; 48 dist files. No existing assertion, threshold or expected value was edited (only removed test line: an import list in walkvalueinputs.test.mjs gained an export).
Checks: bundle-agent-notebook.mjs leaves no diff; both notebooks cmp-identical, 5850802 B each (<6,000,000); every code cell ast.parse OK (3 cells, 0 bad); embed.py check --build: "generated notebooks current / app_shell.b64 and the notebook pins match the repo".
Local test counts (raw): noCompanyNames.test.js 11 pass 0 fail of 11; appReadsUser.test.js 13/13; req481MonitorDisclaimer.test.mjs 1/1; walkvalueinputs.test.mjs 5/5 (batch total 19 pass 0 fail). test_serverless_ci.py not run locally (no pytest on this Arclet); serverless below.
Failures also red on dev: none seen.
Serverless: py run 1042357196640893 on my-aws (test_serverless_ci.py, sha efcedf0335a65e446875698b4070528d5c813ee8), submitted with --no-wait. NOT submitted: py on my-gcp (the hold bars my-gcp for python, py goes to my-adp or my-aws only) and backend on my-aws (D-G13-14 node serverless hold until REQ-1471 is on dev). Node suites need a GitHub CI run for the pushed branch: none exists yet (gh run list on scratch/c98_mtrK is empty), coordinator to trigger.
D-33: no App, job, schema, grant or folder created by this builder.
Not worked on: Medium-or-lower hunks (none found in the merged diffs); the q479f5r2 walker fixes.
mtrKr1: py serverless run 1042357196640893 on my-aws (task 398652877266720, sha efcedf0335a65e446875698b4070528d5c813ee8, test_serverless_ci.py) TERMINATED SUCCESS: 26 passed in 1.57s, 0 failed. Not run: py on my-gcp (hold bars my-gcp for python), backend serverless (D-G13-14 hold).
GitHub CI (workflow_dispatch ci.yml on scratch/c98_mtrKr1, same tree as mtrK code tip efcedf033): run 50465875180 queued 08:33Z, covers backend/shell/frontend node suites.
mtrKr2 GitHub CI 50465875180 (tree = train K code, base d3e8b1a94) FAILED: installer suite and app_shell web 1/4, 2/4 green, frontend unit 1,4,5 green.
mtrKr2 FIXED: REQ-529 wording test (backend/test/req529DatabricksAiWording.test.js, 3 pass 0 fail, noCompanyNames 11 pass) was red only on our branch: merged walker app/scripts/live_walk/walk529.mjs lines 1 and 7 named the retired product; reworded, commit 8718f53a3 pushed. Closing grep on walk529.mjs: 0 hits.
mtrKr2 NOT A PRODUCT FAILURE: repoRoot.test.js (2 tests) is red on every scratch branch because reports/ exists at root; exclude reports/ when the coordinator merges to dev.
mtrKr2 RED ON DEV TOO (same names in dev run 50469573386): launchStalled (also red locally on dev tip cbd61fded), exactJsonSites, pluralText, inspireSetup, showcaseRoutes, liveWalkDryRun timeout, notebook/size/leak job (LEAK_SCAN_PY secret missing), release gate.
mtrKr2 UNPROVEN: browser UI wizard tests (c33WizA2Discover, c39LabelsUx, c43WizChoose, d1Req587Shell: "Maximum update depth exceeded" on the Data step). The train changes only MonitorPage.jsx in frontend src versus base d3e8b1a94, no wizard file, so it is inherited from the older base (dev has 11 frontend commits since). My local playwright comparison produced no output; not confirmed on dev tip.
mtrKr2 py: 5 files red in CI (reports_catalog_literal, v166_names_bound_once, rc3_build_warnings, v130_outputs, v230_app_publish_honesty). Dev tip cbd61fded serverless run 970581218107467 my-aws SUCCESS. Our tip run 771547960894771 my-aws INTERNAL_ERROR (infra), resubmitted once: 904202256387408 my-aws.
D-33: no App, job or schema created; temp git worktree ../devwt is local only.
mtrKr3: run 904202256387408 (py, my-aws) INTERNAL_ERROR, infra, second in a row on the stale base d3e8b1a94. Per the Kr2 next step I merged origin/dev (30dc0cec2) into the train (non-force). Conflicts: serverless_ci.py, serverless_ci_runner.py, test_serverless_ci.py, walk529.mjs taken from dev (dev rewrote them in REQ-1474/1475 and already carries the REQ-529 reword; the train's q471g7r2 serverless_ci hunks are SUPERSEDED-BY dev there); frontend dist reset to dev and rebuilt (npm run build) so the MonitorPage change (REQ-481, REQ-609) is in dist.
mtrKr3 checks on the merged tree: bundle-agent-notebook.mjs no diff; notebooks cmp-identical 5849808 B; noCompanyNames 11/11; appReadsUser + req529DatabricksAiWording 16 pass 0 fail; walkvalueinputs 5/5; req481MonitorDisclaimer 1/1.
D-33: no App, job, schema or grant created by this builder.
mtrKr3 submitted on tip 5ba60e112: py serverless 458680302365298 my-aws (the 5 red py files plus test_serverless_ci.py), GitHub CI ci.yml run 50505627243 (node suites). Not submitted: serverless node suites (D-G13-14 hold), anything on my-adp, my-uae, my-gcp.
L-fix (15:35Z) noted: no Preview, Validate, Repair or MVP step for AI016UC001, AI016UC002 or AI015UC001 was started by this builder; any such step is BLOCKED on REQ-1481.
WAITING 458680302365298 my-aws read it with serverless_ci.py output and read GitHub CI run 50505627243 (gh run view 50505627243 -R amralieg/inspire); failures also red on dev run 50469573386 are named; then write DONE <sha>
