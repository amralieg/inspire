# devp08r1 result (continues devp08) (REQ-1454 harvest, DEV rows). Build under test: origin/dev 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9, serverless my-adp
Node suites (backend, shell, frontend, and any pytest that spawns node) cannot run on serverless today: backend 9260380463436 and shell 1124283746385404 and frontend 259092753044048 on my-adp failed with "Exec format error: 'node'" / "No such file or directory: 'npm'"; backend 950465486672266 on my-gcp failed with the same node exec error (REQ-1471, infra, not a product failure; not re-run).
Aggregate py run 1076793803979193 (14 files): 372 passed, 1 failed; the one failure is v180_kinds_registry_test::test_the_shell_web_kind_helpers_read_the_same_registry, "Exec format error: 'node'" (REQ-1471).
Per-REQ py runs read (my-adp, task run ids in brackets): all three TERMINATED:SUCCESS.
REQ-346 PASS run 818388010779044 [task 791717626790196] my-adp: rc2_choice_guard_test + r47_req396_threshold_pin_test, 34 passed, 0 failed
REQ-398 NOT-PROVABLE shell suite run 1124283746385404 (busy/work/data.test.mjs) died on missing npm on serverless (REQ-1471); screen row, walk at final build
REQ-406 PASS (py half only) run 1013582220099104 [task 933132915546647] my-adp: r17_lost_table_grant_test, rc2a_user_app_grant_test, rfa_grant_scope_test, rfa_notebook_grant_scope_test, 28 passed, 0 failed; node tests (backend accessRequest/c33Fail1ReviewLaunch, shell permissionDialog, UI buildPermissionDialog) NOT-PROVABLE on serverless (REQ-1471), walk at final build
REQ-408 PASS (py half only) run 1013582220099104 [task 933132915546647] my-adp: same 28 passed, 0 failed; node tests (backend permissions/grantScope/sourceScopeRoute, UI accessRequest/implementAppRead) NOT-PROVABLE (REQ-1471). Dialog half superseded by REQ-518.
REQ-414 PASS (py half only) run 52342673937425 [task 203008406341542] my-adp: v200_kinds_demo_data_test 280 passed, 0 failed (505 warnings, threadpoolctl unraisable only); node-spawning v180_kinds_registry_test (1 failure in aggregate run 1076793803979193) and shell approvals.test.mjs NOT-PROVABLE (REQ-1471)
Created assets: none (no App, job, schema or folder besides this branch and work folder).
DONE 22775d5e1
