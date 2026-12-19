# devp14 result (REQ-1454 harvest), base origin/dev 11d51e68a, profile my-adp, serverless
Runs submitted (no-wait, REQ-1088): frontend 174058432497358 (results, implement, req609Kinds, req608Lane6, req649SameSteps, d2ClassifyTreeStep, implementTables); backend 820659039868193 (w92ClassifyRead, implementGreenHub); py 810742261560946 (test_d_c90_03_foreign_page_tables, r45_shared_app_page, v166_app_shell_boundary).
Note: REQ-1471 (no node/npm on serverless) may turn the frontend and backend runs into the python fallback; if so those rows are NOT-PROVABLE on serverless.
Prior runs: frontend 174058432497358 FAILED setup (FileNotFoundError npm, REQ-1471, no test ran); backend 820659039868193 FAILED setup (Exec format error node, REQ-1471, no test ran); py 810742261560946 SUCCESS 35 passed, 0 failed (test_d_c90_03_foreign_page_tables, r45_shared_app_page, v166_app_shell_boundary).
Infrastructure failures resubmitted once on my-aws at 11d51e68a: frontend 137548372516337, backend 737352575805374.
REQ-605 pending frontend 137548372516337
REQ-607 pending frontend 137548372516337
REQ-609 pending frontend 137548372516337 (screen: TESTS-PASS only, walk at final build)
REQ-649 pending frontend 137548372516337 + backend 737352575805374
REQ-E2E-01 pending: py 810742261560946 PASS 35 passed; backend 737352575805374 outstanding
WAITING 137548372516337,737352575805374 my-aws read each run's output: if the python fallback ran (REQ-1471, no node) record NOT-PROVABLE per row, else PASS/FAIL with counts; write final row lines, push, finish with DONE <sha>
