# c112h1471 result (REQ-1471)

REQ-1471 ON-DEV: f40e30a75 (backend deps refusal; with b27a6ed39 shell/frontend refusal and 285c23b90 pre-submit refusals) test app/agent/tests/test_serverless_ci.py::test_req1471_main_exits_2_for_every_suite_serverless_cannot_run_and_submits_the_rest pass
- New guard drives ci.submit for shell, frontend and backend-with-declared-packages (must-fail: ValueError GitHub-CI-only, no archive, no run posted) and py and backend-without-packages (must-keep: run submitted).
- Whole file on current dev (84d185847 plus the guard): 48 passed, local pytest, no serverless run (CI hold).
- Root cause (a1471node): serverless has no npm and installs no packages, so shell/frontend died on npm and backend on MODULE_NOT_FOUND. Those suites are now refused before a run is created; node suites are proven on GitHub CI.
- Live walk: none needed. Resources created (D-33): none.
- Lines added/removed: src 0/0, tests 14/0.


DONE 8b4ff466a
