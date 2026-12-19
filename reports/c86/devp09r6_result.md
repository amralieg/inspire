# devp09r6 result (continues devp09r5) (REQ-1454 harvest)
Carried from devp09: runs pinned to e32c4d162 on my-gcp: backend 442702928624970, py 288866920215095, shell 442155488314818, frontend 133813764992705.
REQ-421 PASS py 288866920215095 on my-gcp, 173 passed 0 failed (v120_metadata_only_guard, req419_build_elite_evidence, v142_scd)
REQ-421 PASS py 288866920215095 on my-gcp (earlier run), 173 passed 0 failed
SERVERLESS CI HOLD (D-G13-14): no new serverless node-suite run submitted; node suites proven on GitHub CI for this branch via workflow_dispatch (run id below).
REQ-421 PASS py 288866920215095 on my-gcp (earlier run), 173 passed 0 failed
REQ-418 PENDING GitHub CI run 50443888559 (backend + frontend jobs, branch scratch/c98_devp09r3 @ bf5f93c5f); py part passed; screen row: walk at final build
REQ-426 PENDING GitHub CI run 50443888559 (app-shell-web jobs)
REQ-460 PENDING GitHub CI run 50443888559; screen row: walk at final build
REQ-484 PENDING GitHub CI run 50443888559 (py part passed); screen row: walk at final build
devp09r5: run 50443888559 still status=queued (27 jobs, none started) at ~1 min; nothing to diagnose, no new serverless run (D-G13-14 hold).
Created resources (D-33): none.
devp09r6: run 50443888559 (branch base bf5f93c5f, 872 commits behind dev) finished FAILURE: 8 jobs red, none a row defect on current dev. backend node 7/4783 red (personReads must-exclude, plural(s) scan, root-tree x2 [reports/ folder on a scratch branch], Genie Code text, demo-walk routes, removed-tab text), frontend unit 3/6 liveWalkDryRun (Cannot find package playwright), frontend browser 2/4 T-592-UI-01, python unit 6/10 rc3_build_warnings, python unit 9/10 v230_app_publish_honesty, frontend unit 1/6 log truncated, leak checks (scratch-branch history), release gate (aggregate).
devp09r6: personReads.test.js (carries the REQ-418 test) fails 1/11 on the old base and passes 11/11 on current origin/dev d3e8b1a94 (local node --test): the red is the stale base, not a REQ-418 defect.
REQ-426 PASS run 50443888559 github: app_shell web suite 1/4, 2/4, 3/4, 4/4 all conclusion=success (old base; raw counts not read)
REQ-418 PENDING fresh GitHub CI run 50466822753 at dev head d3e8b1a94 (branch scratch/c98_devp09r6_ci, no reports/ folder); screen row: walk at final build
REQ-460 PENDING run 50466822753; screen row: walk at final build
REQ-484 PENDING run 50466822753 (py part passed earlier); screen row: walk at final build
No product fix made: no failure reproduces on current dev for the five rows yet; any red in run 50466822753 gets root cause plus fail-first test next session.
Created resources (D-33): branch scratch/c98_devp09r6_ci (CI-only, delete at close); no Apps, jobs, schemas.
WAITING 50466822753 github when finished, read per-job conclusions with `gh run view 50466822753 --repo amralieg/inspire --json jobs`, write one PASS|FAIL line per row (418, 460, 484 as TESTS-PASS ... walk at final build), fix any red from a row's tests at the root with a fail-first test, push, report DONE
