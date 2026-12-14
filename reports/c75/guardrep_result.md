REQ-1042 FIXED guard test app/agent/tests/unit/reports_catalog_literal_test.py reuses ledger_publish.py (new find_catalog_literals plus its SCRATCH_CATALOG pattern and a neutral-placeholder allow-list); no second list. Commit 014159fa9 on scratch/c75_guardrep.
REQ-1042-mustfail PASS planted temp reports/ file (scratch-style three-part name on line 1, catalog field on line 2) is caught; the test also fails with the detector removed (4 failed before, 35 passed after with ledger_leak_gate_test).
REQ-1042-mustkeep PASS file holding only placeholder names, a test file name and a version number passes.
REQ-1042-realscan PASS git ls-files reports/ on origin/dev (983264abd, 10 files): 0 hits, so nothing to sanitize; no file changed besides this result.
CI suites: not enumerated (ci.yml collects tests/unit/*_test.py by listing), so no list edit. Pre-push checks: noCompanyNames 9/9 pass, notebook cmp equal, bundle script no diff, no UI change. Local run: 2 test files.
Lines: src +25 -0 (ledger_publish.py), tests +56 -0 (1 new file). Not touched: scratch/c73_fix616, CI submission.
DONE 014159fa9
