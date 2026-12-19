# devp08 result (REQ-1454 harvest, DEV rows). Build under test: origin/dev 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9, serverless my-adp
Node suites (backend, shell, frontend, and any pytest that spawns node) cannot run on serverless today: backend 9260380463436 and shell 1124283746385404 and frontend 259092753044048 on my-adp failed with "Exec format error: 'node'" / "No such file or directory: 'npm'"; backend 950465486672266 on my-gcp failed with the same node exec error (REQ-1471, infra, not a product failure; not re-run).
Aggregate py run 1076793803979193 (14 files): 372 passed, 1 failed; the one failure is v180_kinds_registry_test::test_the_shell_web_kind_helpers_read_the_same_registry, "Exec format error: 'node'" (REQ-1471).
Per-REQ py runs pending: REQ-346 818388010779044; REQ-406/408 1013582220099104; REQ-414 52342673937425.
REQ-346 PENDING run 818388010779044 (rc2_choice_guard_test, r47_req396_threshold_pin_test)
REQ-398 NOT-PROVABLE shell suite run 1124283746385404 (busy/work/data.test.mjs) died on missing npm on serverless (REQ-1471); screen row, walk at final build
REQ-406 PENDING py run 1013582220099104; node tests (backend accessRequest/c33Fail1ReviewLaunch, shell permissionDialog, UI buildPermissionDialog etc.) NOT-PROVABLE on serverless (REQ-1471)
REQ-408 PENDING py run 1013582220099104; node tests (backend permissions/grantScope/sourceScopeRoute, UI accessRequest/implementAppRead) NOT-PROVABLE (REQ-1471). Dialog half superseded by REQ-518.
REQ-414 PENDING py run 52342673937425; node-spawning test v180_kinds_registry_test and shell approvals.test.mjs NOT-PROVABLE (REQ-1471)
WAITING 1013582220099104,818388010779044,52342673937425 my-adp read pass counts for each run (databricks jobs get-run-output), fill the PENDING rows, push, then DONE
