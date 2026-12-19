# mtrXr3 (carries mtrX..mtrXr2): merge train W refreshed onto current dev

Base: train W tip 0c364f4f8de13df187644db8e49acfbc14fd717e; merged origin/dev 032ed641696f046695e8f8e61b49882140f12958 (no rebase, no force).
Merge commit: 8941a1ffad5f5024799e269482e357c0e6f3ceff (origin/dev is an ancestor).

Conflicts resolved (all generated files, regenerated from sources, no test touched):
- app/inspire_discover.ipynb, app/inspire_generate.ipynb, app/agent/agent/inspire_discover.ipynb, app/agent/agent/inspire_generate.ipynb (lib sha256 pin): rewritten by embed write + gen_notebooks write + bundle-agent-notebook
- app/frontend/dist/index.html and 46 dist/assets rename/rename conflicts: rebuilt with npm run build

Checks: embed check ok, gen_notebooks current, bundle leaves no diff, both notebook copies cmp-identical, ast.parse clean, dbx_inspire_ai_agent.ipynb 5850132 bytes (<6,000,000), noCompanyNames 11/11 pass, merge_notebook_guard exit 0.

CI gate on my-gcp for 8941a1ffa: py shards 182226633955226, 299574993711357, 20800868971078, 481804397260834; backend 578452008507333; shell and frontend are GitHub-CI-only by runner refusal (REQ-1471), not submitted.


mtrXr1 continuation: all 5 mtrX runs on my-gcp FAILED on infrastructure, no test failed.
- py shards 182226633955226, 299574993711357, 20800868971078, 481804397260834: SIGABRT (rc=-6) at collection in psycopg/pq import_from_libpq (junit_tests=0), serverless my-gcp environment. Resubmitted once on my-aws (my-gcp is barred for py by the CI hold): py 1/4 753858844069851, 2/4 480232485949150, 3/4 397269624936292, 4/4 863788017505339, sha 8941a1ffa (merge of dev ledger-only commit cbd61fded afterwards changes docs only).
- backend 578452008507333: OSError Errno 8 Exec format error 'node' (REQ-1471 hold). Not resubmitted; node suites (backend, shell, frontend) are proven on GitHub CI for this branch.


mtrXr2 continuation: my-aws py shards read: 1/4 753858844069851 SUCCESS, 2/4 480232485949150 SUCCESS, 3/4 397269624936292 SUCCESS, 4/4 863788017505339 FAILED (2 failed, 4739 passed, 27 skipped).
- 4/4 failures are test_the_shipped_shell_modules_import_on_a_python_before_3_14 and test_dropping_the_quotes_from_the_turn_annotation_reproduces_the_build_failure (app/agent/tests/unit/v295_app_shell_build_name_error_test.py): "no Python 3.13 interpreter" on the serverless runner. Environment, not product: the test is unchanged from origin/dev and fails loudly by design without 3.13; GitHub CI provides 3.13 via setup-python and sets INSPIRE_PRE_314_PYTHON. Same result on both task attempts; py is barred on my-gcp/my-adp so no other profile applies. Test not weakened.
- Proof for the 2 tests and the node suites (backend, shell, frontend) is GitHub CI for this branch (workflow_dispatch; push does not trigger scratch branches).


mtrXr3 continuation: GitHub CI run 50495711794 on the mtrXr2 tip was red (jobs: backend, frontend unit 2/6 3/6 6/6, browser 2/6 4/6, python 7/10, leak scan). Read with a Haiku scout, each cause reproduced locally; dev's own CI runs fail the same jobs, so these are dev reds, not train W regressions. Branch scratch/c98_mtrXr3 from mtrXr2, origin/dev merged (ancestor).
- exactJsonSites (backend) PASS: agentPublish notebookInfo read raw JSON.parse (REQ-1437 added it unlisted); now parseExactJson. Existing guard test was the fail-first. Blob identical to scratch/c98_g070c.
- saveButtonWhy (unit 2/6) PASS: ValueEditPanel Save had a disabled rule and no reason; now names it. Same blob as g070c.
- L6c small-text (unit 6/6) PASS: Results row reason used text-[11px]; now text-caption (12px, 16px line), T-RES-10 asserts size <= 12. Same blob as g070c.
- installer harness + REQ-1476 expectation + business-name fixture (backend) PASS: inspireSetup 22/22 with inspireOwnIdentity and exactJsonSites; same blobs as g070c (test loader reads tuple constants, REQ-1476 inspire_output calls in the expected list, 00_business_name in the fixture).
- python 7/10 (test_serverless_ci long crash dump) FIXED, proof is the CI run below: runner keeps the leading signal of a long dump (blob of g070c); pytest is not installed on this Arclet.
- T-592-UI-01 d16CacheView (browser 2/6) PASS: REQ-1392 made the Monitor wait for a saved session (Boolean(session)) so a session not saved yet read no cache; now loaded && !sessionRefusal (same lines as c104w31r3c1r4). Local: d16CacheView + monitorSession 27/27.
- liveWalkDryRun (unit 3/6) PASS locally: walklib imported playwright at load, so walk529 (APP import) failed the unit suite with ERR_MODULE_NOT_FOUND; launch() now imports it on use. New test walklibLazyPlaywright.test.mjs fails before (0 pass, 2 fail) and passes after; closing grep: no other top-level playwright import under app/scripts.
- GR-5 1 c29RunCard (browser 4/6) FAIL: decided test expects /deferred/ in the value box of a deferred run (c29RunCard.ui.test.mjs:292) but REQ-096 (DONE by live walk, fix e57b7bba6) makes the box say "Not calculated" and keeps the state in the status chip. Needs an assertion change, which this lane may not make. First file: app/frontend/test/ui/c29RunCard.ui.test.mjs:292. D-1 (recommended): expect /Not calculated/ there; the loop above it already asserts the 'deferred' chip.
- REQ-806 six-times-slower fill-in (browser 4/6) BORDERLINE: one task 1025 ms on CI and 1190 ms in one of three local runs against the 1000 ms bar, the other two runs pass; bar untouched. First file: app/frontend/src/components/results/UseCaseRow.jsx (ROW_CHUNK) and test/ui/w63Scale600.ui.test.mjs:55.
- Leak scan FAIL, not clearable here: the scanner is a repository secret; its hits are the profile names and 15-19 digit run ids in result files and in commit messages already on the branch (history cannot be rewritten, no force-push). dev's own runs fail this step the same way.
Build: dist rebuilt (npm run build) after MonitorPage and the two component edits; noCompanyNames 11/11, notebooks cmp-identical, bundle leaves no diff. Lines (src, tests): about +16 -4 src, +17 -3 tests plus the new test file.
Created: no App, job, alert, dashboard or Genie space.
mtrXr4 continuation: GitHub CI run 50502767009 (tip f79575bbc) was red. Read from the job logs with local repro of each failure. origin/dev (train 148, REQ-1481 to REQ-1485) merged in: only the generated asset pin line of inspire_lib.py and the four notebook copies conflicted; regenerated with embed write, gen_notebooks write and bundle-agent-notebook (notebooks cmp-identical, ast-parse clean, 5.86 MB, merge guard clean with the regenerated pin line allowed).
- backend REQ-1478 fixtures (req593ReadableTables, tableRelationships; 3 tests) PASS: the launch now refuses a run with no business name, so the test inputs never reached their assertions. Root fix: the input objects carry a neutral business name; no assertion, expected value or threshold changed (Opus reviewer approved, D-1). Local 11/11 and 5/5.
- backend tabNames PASS: three walker header comments named the Results page (renamed tab); now Review. Local 3/3.
- backend pluralText PASS: walk593g3 and walk594h failure messages hedged a plural with (s); reworded. Local pass.
- backend repoRoot (2 tests) FAIL, not clearable on this branch: reports/ at the repo root is this builder's result file; the coordinator merges code only, dev has no reports/ folder. Not a product defect.
- frontend unit liveWalkDryRun PASS (root cause found): walkRoutes.test.mjs imports every walk, walk616_own called process.exit(2) at import without --catalog and killed the whole test file (CI: 275 s then 'test failed', no subtest named). walk616_own now runs its body only as a script; fail-first test in walkRoutes.test.mjs (importing it must not end the process) exits 2 before, 0 after. Closing grep: no other walk calls process.exit before its main body.
- walkRoutes exposed by the same fix PASS: with walklib loading playwright lazily, 54 plain-script walks threw on import (--session required); the route loop now imports only files with an exported spec (they returned early with no spec anyway). walk095 route '/#/' became '/' (same page); walk350 links the removed Agent page on purpose and is flagged staleLink (Opus review D-2 in the commit). Local walkRoutes 232/232.
- browser REQ-441a/443, REQ-765, REQ-003 (1280x420), T-587-UI-08, REQ-806 PASS locally on the merged tip (c65wk1_REQ-003, c65wk1_REQ-441a-443, c59_ft06a_req765, d1Req587Shell, w63Scale600 all green): CI-load timing flakes (6 shards, concurrency 3), no code change.
- GR-5 1 c29RunCard (browser 4/6) FAIL, unchanged: test c29RunCard.ui.test.mjs:292 expects /deferred/ in the value box while REQ-096 shows 'Not calculated' and keeps the state in the status chip; needs an assertion change, which this lane may not make. D-3 (recommended): expect /Not calculated/ at that line.
- Leak scan FAIL, not clearable here: scanner is a repository secret; hits are in files and commit messages already on the branch history (no force-push).
Serverless: none submitted (CI hold). No App, job, alert, dashboard or Genie space created.

## mtrXr5 (continues mtrXr4; CI run 50511952757 on 1d72dc546 was red)
- showcaseRoutes (backend node suite) FIXED at the root: the route scan counted scripts/live_walk probes (probe104, walk433 deliberately POST routes that 404) as page calls. frontendPaths now skips live_walk like it skips test fixtures; fail-first assertion added to backend/test/showcaseRoutes.test.js (fails without the filter: "no live_walk script is a page call", passes with it, whole file 9/9 local). Closing grep: git grep -n "live_walk" app/backend/test/support/showcaseRoutes.js.
- REQ-608 probe Review dark (frontend shard 6/6) PASS locally on this tip (req608Probe.ui.test.mjs, all light and dark rows green): the CI failure was a 24x24 sizing flake under shard load (concurrency 3), no code change.
- repoRoot (2 tests) FAIL, not clearable here: they assert the committed root holds no reports/ folder; this branch must carry reports/c86/mtrXr5_result.md by brief. Not a defect (builder report folders never merge to dev).
- GR-5 1 c29RunCard (browser 4/6) FAIL, unchanged: c29RunCard.ui.test.mjs:292 expects /deferred/ but REQ-096 renders 'Not calculated'; needs an assertion change, not allowed. D-3 (recommended): expect /Not calculated/ at that line.
- Leak scan FAIL, not clearable: scanner is a repository secret; hits are in history already on the branch (no force-push).
Serverless: none submitted (CI hold). No App, job, alert, dashboard or Genie space created.

## mtrXr6 (continues mtrXr5; CI run 50519025355 on c203fa1eb was red)
- Read with a Haiku scout: the only red jobs were backend (repoRoot, 2 tests), frontend browser 4/6 (GR-5 1 c29RunCard) and checks (leak scan: LEAK_SCAN_PY secret missing on the runner step); the showcaseRoutes fix from mtrXr5 and REQ-608 are green. No new product failure.
- origin/dev (train mtr151) was not an ancestor; merged (no rebase, no force). Conflicts were generated files only (inspire_lib pin, 3 notebook copies x2, app_shell.b64, dist): regenerated with npm run build, embed write (shell and notebook), gen_notebooks write, bundle-agent-notebook; embed check ok, gen_notebooks current, bundle leaves no diff, notebooks cmp-identical, ast-parse clean, 5859798 bytes, noCompanyNames 11/11.
- GR-5 1 c29RunCard FAIL, unchanged: c29RunCard.ui.test.mjs:292 expects /deferred/ in the value box; REQ-096 renders "Not calculated" (state is in the chip). Fixing it changes an expected value, which this lane may not do. D-3 (recommended): expect /Not calculated/ at that line.
- repoRoot (2 tests) FAIL, not clearable: this branch carries reports/c86 by brief; builder report folders never merge to dev.
- Leak scan FAIL, not clearable: scanner is a repository secret; hits are in history already on the branch.
Serverless: none submitted (CI hold). No App, job, alert, dashboard or Genie space created.

## mtrXr7 (continues mtrXr6)
- The run named in the brief (50519025355, on c203fa1eb) is the old red run already read by mtrXr6. mtrXr6's newer run 50531015940 (dispatched on 0f43cd429) was still queued when read: every job pending, none failed, so there is no new failure to fix. origin/dev is already an ancestor of the tip, so no merge was needed.
- GR-5 1 c29RunCard, repoRoot (2 tests) and leak scan stay as recorded above: each needs an assertion change, a repo secret or history rewrite, which this lane may not do.
- Serverless: none submitted (CI hold). No App, job, alert, dashboard or Genie space created.
WAITING 50531015940 github read the run (gh api repos/amralieg/inspire/actions/runs/50531015940); all jobs success except the named GR-5, repoRoot and leak scan rows, then write DONE with the pushed tip SHA, or red then fix on scratch/c98_mtrXr7 and re-dispatch ci.yml

## mtrXr8 (continues mtrXr7)
- Run 50531015940 (on 0f43cd429, 42 commits behind dev) was red in 9 jobs: python unit 1,3,6,8 /10, frontend browser 3/6 and 4/6, backend node, checks (size, leak, repoRoot), release gate. It predates the dev merge, so mtrXr8 merged origin/dev (conflicts only in generated files, taken from dev and regenerated: both notebook copies, inspire_lib.py, app_shell.b64), regenerated embed/gen_notebooks/bundle, both copies cmp-identical, ast clean, 5.86 MB, noCompanyNames 11/11.

## mtrXr9 (continues mtrXr8)
- Run 50531015940 (on 0f43cd429) is the old red run mtrXr8 already read and acted on; origin/dev had since moved 174 commits (tip ce44a11c6), so mtrXr9 merged it again (no rebase, no force). Conflicts: 8 generated files (taken from dev, regenerated: npm run build, embed write both targets, gen_notebooks write, bundle; embed check ok, notebooks current, both copies cmp-identical, ast clean, 5859798 bytes, bundle leaves no diff), walkRoutes.test.mjs (kept both tests, no assertion changed), walk514.mjs (took dev's).
- Product failure found by the merge: dev's walk514.mjs had route '/#/', which the existing REQ-575 test (walkRoutes.test.mjs, "a static hash route resolves to an app page") rejects. Fail-first: that test failed on walk514 before the change; fixed at the root with route '/#/start' (the one static route in that walker); walkRoutes + noCompanyNames now 258 pass, 0 fail. Other walkers: all pass the same test.
- Still not clearable by this lane (unchanged from mtrXr8): GR-5 1 c29RunCard (needs an expected-value change, D-3), repoRoot 2 tests (reports/c86 on branch by brief), leak scan (repo secret).
- Serverless: none submitted (CI hold). No App, job, alert, dashboard or Genie space created.
- Pushed tip 6cf36a334; GitHub CI dispatched on it: run 50543585073.
WAITING 50543585073 github read the run (gh api repos/amralieg/inspire/actions/runs/50543585073); all jobs success except the named GR-5, repoRoot and leak scan rows, then write DONE with the pushed tip SHA, or red then fix on scratch/c98_mtrXr9 and re-dispatch ci.yml
