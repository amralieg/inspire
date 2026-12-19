# crdgates (D-GATES)

D-GATES ALREADY-ON-DEV ffcf3990b (merged as 7919d0c15): app/agent/tests/test_serverless_ci.py, 46 passed on origin/dev fe8591650.
(Branch holds only this docs commit on top of origin/dev fe8591650; DONE sha is that dev tip, the code commit.)
D-GATES ON-DEV: app/scripts/serverless_ci.py has one per-suite timeout table (py 5400 s > measured 72 min, default 3000 s); test_full_python_suite_budget_exceeds_the_measured_72_minutes is red on ffcf3990b~1 (1 failed, 33 passed) and green on dev.
Closing grep: no other hard-coded run timeout site in app/scripts (slot_run.sh is not in the repo; the serverless_ci.py budget is the only one).
No app commit needed. Serverless run: NOT-WALKED (CI hold; python test run locally, one file). No Apps, jobs or alerts created.

DONE fe8591650
