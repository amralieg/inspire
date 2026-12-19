# devp14 result (REQ-1454 harvest), base origin/dev 11d51e68a, profile my-adp, serverless
Runs submitted (no-wait, REQ-1088): frontend 174058432497358 (results, implement, req609Kinds, req608Lane6, req649SameSteps, d2ClassifyTreeStep, implementTables); backend 820659039868193 (w92ClassifyRead, implementGreenHub); py 810742261560946 (test_d_c90_03_foreign_page_tables, r45_shared_app_page, v166_app_shell_boundary).
Note: REQ-1471 (no node/npm on serverless) may turn the frontend and backend runs into the python fallback; if so those rows are NOT-PROVABLE on serverless.
REQ-605 pending frontend 174058432497358
REQ-607 pending frontend 174058432497358
REQ-609 pending frontend 174058432497358
REQ-649 pending frontend 174058432497358 + backend 820659039868193
REQ-E2E-01 pending py 810742261560946 + backend 820659039868193
WAITING 174058432497358,820659039868193,810742261560946 my-adp read each run's RESULT line (rc, counts), write one PASS/FAIL/NOT-PROVABLE line per row, push, finish with DONE <sha>
