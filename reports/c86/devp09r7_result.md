# devp09r7 result (continues devp09r6) (REQ-1454 harvest)
Carried from devp09: runs pinned to e32c4d162 on my-gcp: backend 442702928624970, py 288866920215095, shell 442155488314818, frontend 133813764992705.
REQ-421 PASS py 288866920215095 on my-gcp, 173 passed 0 failed (v120_metadata_only_guard, req419_build_elite_evidence, v142_scd)
REQ-421 PASS py 288866920215095 on my-gcp (earlier run), 173 passed 0 failed
SERVERLESS CI HOLD (D-G13-14): no new serverless node-suite run submitted; node suites proven on GitHub CI for this branch via workflow_dispatch (run id below).
REQ-421 PASS py 288866920215095 on my-gcp (earlier run), 173 passed 0 failed
devp09r5: run 50443888559 still status=queued (27 jobs, none started) at ~1 min; nothing to diagnose, no new serverless run (D-G13-14 hold).
devp09r6: run 50443888559 (branch base bf5f93c5f, 872 commits behind dev) finished FAILURE: 8 jobs red, none a row defect on current dev. backend node 7/4783 red (personReads must-exclude, plural(s) scan, root-tree x2 [reports/ folder on a scratch branch], Genie Code text, demo-walk routes, removed-tab text), frontend unit 3/6 liveWalkDryRun (Cannot find package playwright), frontend browser 2/4 T-592-UI-01, python unit 6/10 rc3_build_warnings, python unit 9/10 v230_app_publish_honesty, frontend unit 1/6 log truncated, leak checks (scratch-branch history), release gate (aggregate).
devp09r6: personReads.test.js (carries the REQ-418 test) fails 1/11 on the old base and passes 11/11 on current origin/dev d3e8b1a94 (local node --test): the red is the stale base, not a REQ-418 defect.
REQ-426 PASS run 50443888559 github: app_shell web suite 1/4, 2/4, 3/4, 4/4 all conclusion=success (old base; raw counts not read)
No product fix made: no failure reproduces on current dev for the five rows yet; any red in run 50466822753 gets root cause plus fail-first test next session.
devp09r7: GitHub CI run 50466822753 (dev head d3e8b1a94, branch scratch/c98_devp09r6_ci) finished FAILURE: 13 of 28 jobs red, 15 green (installer suite, app_shell web 1-4/4, python unit 0,1,2,5,8/10, frontend unit 1,2,4,5,6/6).
devp09r7: red jobs are NOT row tests. 39 failing test titles (backend node 12: inspireSetup x5, repoRoot x2, tabNames, showcaseRoutes, req529 Genie Code wording, pluralText, exactJsonSites; frontend browser 2/4,3/4,4/4: wizard/Links/Start/value-map tests; frontend unit 3/6: liveWalkDryRun, Cannot find package playwright; python unit 3,4,6,7,9/10, leak checks, release gate). Per-title match of the log against the row test files: 0 failures in any row test file.
REQ-418 TESTS-PASS GitHub CI run 50466822753 (dev head d3e8b1a94): backend personReads 11/11, spIdentity 8/8, sourceAccessPolicyRead 9/9, implementTableReads 14 of 17 titles matched all passed, req418NativeListing matched titles passed, 0 failed (titles read from the job log); walk at final build
REQ-460 TESTS-PASS GitHub CI run 50466822753: frontend browser implementUninstallShared 2/2 passed, implementApp 18 of 21 matched titles passed, 0 failed; walk at final build
REQ-484 TESTS-PASS GitHub CI run 50466822753: live_walk mvpValueChecks 2/2 passed, 0 failed (py part passed on my-gcp earlier); walk at final build
REQ-426 PASS run 50466822753 github: app_shell web suite 1/4, 2/4, 3/4, 4/4 all conclusion=success on dev head d3e8b1a94
REQ-421 PASS py 288866920215095 on my-gcp, 173 passed 0 failed (v120_metadata_only_guard, req419_build_elite_evidence, v142_scd)
No product fix made: no row test fails on dev head. Titles not matched in the log (3 in implementTableReads, 3 in implementApp, 1 in req418NativeListing) are counted neither passed nor failed (title text built from template strings).
Out of row scope, for the coordinator (not worked here): the 39 red titles above are dev-head defects; python unit 4/10 reports_catalog_literal_test and backend repoRoot are caused by reports/ folders being tracked on a scratch branch.
Created resources (D-33): none by this session; the CI-only branch scratch/c98_devp09r6_ci from devp09r6 deleted at close.
DONE c8f6f6854
