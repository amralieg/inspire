# nb100 result (REQ-1471)

Root cause: dev refused shell and frontend on serverless but still ran backend with `node --test` and no node_modules (no npm on serverless), so every backend file requiring express died MODULE_NOT_FOUND. Earlier branch a1471node found no node-by-arch code to fix, so no Exec format error cause exists in the tree.
Fix: deps_refusal() in app/scripts/serverless_ci_runner.py, called in preflight (before any run is created) and in main (on the snapshot). Backend is GitHub-CI-only while app/backend/package.json is present and node_modules is not. Existing node_refusal tests untouched.
Closing grep: node_refusal/preflight/main are the only entry points (3 sites); all call deps_refusal or node_refusal.
Tests: app/agent/tests/test_serverless_ci.py::test_backend_is_refused_when_its_packages_are_declared_but_not_installed fails before (no deps_refusal), passes after; whole file 47 passed. noCompanyNames 11/11, notebook cmp ok, bundle no diff. No serverless run submitted (CI hold). No App, job or other asset created (D-33). Lines: src +18/-0, tests +15/-0.
Decision for the coordinator (D-n): backend is now GitHub-CI-only on serverless like shell and frontend; the gate reports backend as a refused submit. Not worked: live walk and ledger flip (coordinator).

REQ-1471 FIXED f40e30a75 test app/agent/tests/test_serverless_ci.py fail-before pass-after
DONE 8f906e770
