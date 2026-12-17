# rv2 REQ-1461 ledger reconciliation (partial, over time budget)
Python tests run with pytest from app/agent (sqlglot installed). Node tests NOT run: no node_modules in the clone (playwright/deps absent), so those rows are code-on-dev only.
REQ-030 ON-DEV 87546a08c c1f067f2c c47pin_req030_test.py 2/2
REQ-037 ON-DEV 406050655 803c45685 57762ed3a; ledger says OPEN (rc.8 walk partial); test appReadsFirstRun/preflightParity not run 0/0
REQ-038 ON-DEV 18f1d8272; ledger FAIL at pick (copy sentence only in launch warning); preflightParity.test.js not run 0/0
REQ-039 ON-DEV 500496db0; test_setup.py not run 0/0; new-SP grant at deploy never walked
REQ-040 ON-DEV ed205fd30; waitingAsk/waitingOwner/waitingSections.test.mjs not run 0/0
REQ-041 ON-DEV 901940c56 a4051ab8b; ledger OPEN (no refusal card reached in walks); refusalOwnerWording.test.mjs not run 0/0
REQ-042 ON-DEV 2043bbe1f 881738f79 b3290c118; accessSentences.test.js not run 0/0
REQ-043 ON-DEV c1f067f2c; c47pin_req043_test.py 7/7
REQ-044 ON-DEV 231cf9956 1cd29617e b71a83a17; genieOffText.test.mjs not run 0/0
REQ-045 ON-DEV 500496db0 8077b3e03; c47pin_req045_add_column_test.py 1/1
REQ-046 OPEN ledger REOPENED (live v9 not fully published, 2 unmet asks, with REQ-290 P87); pin c47pin_req046_unmet_published_test.py 1/1 passes, so the live gap is not covered by it
REQ-047 ON-DEV 8077b3e03; c47pin_req047_remove_section_test.py 1/1
REQ-048 ON-DEV 500496db0 8077b3e03; c47pin_req048_scheduled_refresh_test.py 2/2
REQ-051 ON-DEV 6e107d9be 10c0231af; entityMatching.test.mjs not run 0/0
REQ-052 ON-DEV 6e107d9be 79968c4e8; c47I43Untested.test.mjs not run 0/0
REQ-053 ON-DEV 87546a08c; agent.test.mjs "answer table reads headers in plain words" needs playwright, not run 0/0
REQ-054 ON-DEV 232e50ead fb1f2d437 5a1aa683a; saveButtonWhy.test.mjs not run 0/0
REQ-057 ON-DEV 1f06d5ba5 909dd6336; workReopen.test.mjs not run 0/0
REQ-058 ON-DEV ed205fd30; work_tab_due_first_test.py 6/6
No OPEN row fixed; no code changed; no walks; no Apps/jobs created.
BLOCKED over time budget (clone rate-limited about 9 min, then tooling set-up); node-test rows need npm ci in app/ and a rerun
