# wb75r1: continuation of wb75 (REQ-346 REQ-348 REQ-374 REQ-421 REQ-426)
Build under test: origin/dev 484920d7af817003c4664b3a83148d70136c3418, dry-run v1.6.2-rc.9, scratch App inspire-c98-wb75 (my-gcp, RUNNING, installer run 766791532775467 SUCCESS).
Py suite run 817756739709064 (my-aws, 15 files for REQ-346/348/374/421): SUCCESS, 1215 passed, 0 failed (summary line of the run output).
GitHub CI 50483148894 on 484920d7a: overall FAIL (backend node suite, frontend unit 2/6 and 3/6, browser 2/4 and 4/4, app_shell 4/4, release gate); none of the failing tests is a REQ-426 test (failed names: parseExactJson, deploy bundles, SaveButton reason, T-592-UI-01, liveWalkDryRun, "a line the App fixed shows once"). Not worked here: those unrelated reds.
Smoke walk (home, both viewports, console/4xx/5xx, asset hash) submitted: run 722180567627330 my-gcp, results /Workspace/Users/amr.ali@databricks.com/walks_wb75r1/wb75r1_20261219T132609Z
REQ-348 PASS 484920d7a py run 817756739709064 (v146/v144/v140/v150/v157/v162/v164 files, 1215 passed); test-only row, no screen
REQ-421 PASS 484920d7a py run 817756739709064 (v120_metadata_only_guard_test.py in the 1215 passed); test-only row, no screen
REQ-426 PASS 484920d7a GitHub CI 50483148894: "REQ-426: every one of the 51 kinds maps to exactly one known mode" and "kinds per mode match the plan" passed (app_shell 2/4), the 33-queue and 18-other Work tests passed (app_shell 3/4); the only app_shell red (4/4) is a different test
REQ-346 NOT-PROVEN 484920d7a rc2_choice_guard_test.py passed in py run 817756739709064, but the ledger row asks for a live MVP build walk (method-only repair must not be refused); not started
REQ-374 NOT-PROVEN 484920d7a py run passed, but the ledger row asks for a live build on a constant-measure table; not started
WAITING 722180567627330 my-gcp when the smoke run ends: read results.json (health, asset hash, 1440x900 and 1280x800, 0 console errors, no 4xx/5xx), add its PASS/FAIL line; start the MVP build walks for REQ-346 and REQ-374 (WAITING on their run ids); then delete App inspire-c98-wb75 (D-33)
