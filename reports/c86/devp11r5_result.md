# devp11 (REQ-1454 harvest, D-G17-6 4e). Tested SHA e32c4d1626f17b43967e56161967f394d1533fca (origin/dev e32c4d162), profile my-adp (Governor order: my-adp first)
Serverless suite runs submitted via app/scripts/serverless_ci.py:
- py run 100551675929470: req540_focus_designer_test.py, req542_public_focus_spec_test.py, s01_person_reads_test.py (REQ-540, REQ-593a)
- backend run 839281884074939: c28Vibe, c28InfogRoute (REQ-572, REQ-574), req593aAllowedReasons, req593a_identity, discoverAppAccess, routeIdentity, s01RunAgain, s01Snapshot (REQ-593a)
- frontend ui run 44636274907620: req546_547_550_pins.ui, c28Vibe.ui, c28Dialog.ui (REQ-546, REQ-572; screens: tests only, walk at final build)
Rows pending run results; no App, job or schema created by this session (D-33 nothing to delete).
REQ-540 PASS py run 100551675929470 my-adp, 22 passed 0 failed (req540_focus_designer, req542_public_focus_spec, s01_person_reads), sha e32c4d162
REQ-593a PARTIAL py part PASS (run 100551675929470, 22 passed); backend part pending run 872642716268823 my-gcp
REQ-546 PENDING ui tests run 322097870808117 my-gcp (screen: tests only, walk at final build)
REQ-572 PENDING backend 872642716268823 + ui 322097870808117 my-gcp (walk at final build)
REQ-574 PENDING backend run 872642716268823 my-gcp
Infra note: my-adp runs 839281884074939 (backend) and 44636274907620 (frontend) INTERNAL_ERROR before any test: 'node' Exec format error / 'npm' not found on the serverless image; not a product failure; resubmitted once on my-gcp. No App, job or schema created (D-33 nothing to delete).
devp11r2: runs 872642716268823 and 322097870808117 (my-gcp) FAILED in infra, no test reached: task 818418204895091 'OSError Exec format error: node' (backend), task 941518764879635 "FileNotFoundError: 'npm'" (frontend); same on my-adp earlier. Root cause: serverless_ci_runner.py checked only shutil.which('node'). Fixed in 04e59d82c (node_usable/ensure_node installs nodejs-wheel-binaries); fail-first tests in app/agent/tests/test_serverless_ci.py, 23 passed after. Note: commit message cites REQ-1470 loosely.
Local note: noCompanyNames.test.js hangs here (cancelled, event loop resolved) on node v24; not run to completion locally, coordinator CI covers it.
No App, job or schema created (D-33 nothing to delete). Per Governor 17 no new runs on my-gcp; resubmitted on my-adp.
REQ-593a PARTIAL py part PASS (run 100551675929470); backend part pending run 971229597755346 my-adp
REQ-574 PENDING backend run 971229597755346 my-adp
REQ-572 PENDING backend 971229597755346 + ui 871995844622989 my-adp (walk at final build)
REQ-546 PENDING ui run 871995844622989 my-adp (walk at final build)
devp11r3: runs 971229597755346 (backend) and 871995844622989 (frontend) on my-adp FAILED with `RuntimeError: no test files selected` (task runs 319329288055475, 746235370646974; files="", shard 1/1); no test executed. node/npm were not the cause this time (the 04e59d82c runner ran). Locally collect finds 599 backend / 587 frontend files in `git archive` of the same tree, so the cause on serverless is not visible in the Jobs API output; the error carried no detail.
Fix 881c5c682: the empty-selection error now names suite, globs, unfiltered file count, base dir existence and snapshot top-level entries (fail-first test test_empty_selection_error_names_the_suite_globs_and_snapshot_contents; 24 passed after, 1 failed before). Resubmitted once on my-aws, sha 881c5c682.
REQ-546 PENDING ui run 946857613320846 my-aws (walk at final build)
REQ-572 PENDING backend 387620037275751 + ui 946857613320846 my-aws (walk at final build)
REQ-574 PENDING backend run 387620037275751 my-aws
REQ-593a PARTIAL py part PASS (run 100551675929470, 22 passed); backend part pending run 387620037275751 my-aws
No App, job or schema created (D-33 nothing to delete).
devp11r4: runs 387620037275751 (backend) and 946857613320846 (frontend) on my-aws ended TIMEDOUT after ~3070s (task runs 913462363074166, 911110321326209; job timeout 3000s, no output returned). They got past "no test files selected" (881c5c682 diagnostic fixed that path), so the empty-selection bug is gone; the cause is a whole-suite single shard (599 backend / 587 frontend files) exceeding the 3000s run timeout. Infra, not a product failure.
REQ-1471 is on dev (b27a6ed39): serverless CI now refuses npm suites, and the CI hold forbids new node-suite serverless runs, so resubmitting was not allowed. Proof of the node suites goes to GitHub CI (workflow_dispatch of ci.yml on this branch).
REQ-546 PENDING GitHub CI run 50444896965 (ci.yml, workflow_dispatch on scratch/c98_devp11r4, frontend shards 1-4; walk at final build)
REQ-572 PENDING GitHub CI run 50444896965 backend + frontend jobs (walk at final build)
REQ-574 PENDING GitHub CI run 50444896965 backend job
REQ-593a PARTIAL py part PASS (run 100551675929470, 22 passed); backend part pending GitHub CI run 50444896965
No App, job or schema created (D-33 nothing to delete).
WAITING 50444896965 github-actions read the backend and frontend job logs (gh run view 50444896965 --repo amralieg/inspire --log-failed); write final lines for REQ-546, REQ-572, REQ-574, REQ-593a, fix any FAIL with a fail-first test, push
devp11r5: GitHub CI run 50444896965 (ci.yml, sha e07ef0ffd) is still entirely queued (all 27 jobs, none started); nothing to read yet. No new serverless node run submitted (CI hold). Rows unchanged: REQ-546 PENDING, REQ-572 PENDING, REQ-574 PENDING, REQ-593a PARTIAL (py part PASS run 100551675929470).
No App, job or schema created (D-33 nothing to delete).
WAITING 50444896965 github-actions read the backend and frontend job logs (gh run view 50444896965 --repo amralieg/inspire --log-failed); write final lines for REQ-546, REQ-572, REQ-574, REQ-593a, fix any FAIL with a fail-first test, push
