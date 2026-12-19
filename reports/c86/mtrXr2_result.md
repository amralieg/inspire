# mtrX: merge train W refreshed onto current dev

Base: train W tip 0c364f4f8de13df187644db8e49acfbc14fd717e; merged origin/dev 032ed641696f046695e8f8e61b49882140f12958 (no rebase, no force).
Merge commit: 8941a1ffad5f5024799e269482e357c0e6f3ceff (origin/dev is an ancestor).

Conflicts resolved (all generated files, regenerated from sources, no test touched):
- app/inspire_discover.ipynb, app/inspire_generate.ipynb, app/agent/agent/inspire_discover.ipynb, app/agent/agent/inspire_generate.ipynb (lib sha256 pin): rewritten by embed write + gen_notebooks write + bundle-agent-notebook
- app/frontend/dist/index.html and 46 dist/assets rename/rename conflicts: rebuilt with npm run build

Checks: embed check ok, gen_notebooks current, bundle leaves no diff, both notebook copies cmp-identical, ast.parse clean, dbx_inspire_ai_agent.ipynb 5850132 bytes (<6,000,000), noCompanyNames 11/11 pass, merge_notebook_guard exit 0.

CI gate on my-gcp for 8941a1ffa: py shards 182226633955226, 299574993711357, 20800868971078, 481804397260834; backend 578452008507333; shell and frontend are GitHub-CI-only by runner refusal (REQ-1471), not submitted.


mtrXr1 continuation: all 5 mtrX runs on my-gcp FAILED on infrastructure, no test failed.
- py shards 182226633955226, 299574993711357, 20800868971078, 481804397260834: SIGABRT (rc=-6) at collection in psycopg/pq import_from_libpq (junit_tests=0), serverless my-gcp environment. Resubmitted once on my-aws (my-gcp is barred for py by the CI hold): py 1/4 753858844069851, 2/4 480232485949150, 3/4 397269624936292, 4/4 863788017505339, sha 8941a1ffa (merge of dev ledger-only commit cbd61fded afterwards changes docs only).
- backend 578452008507333: OSError Errno 8 Exec format error 'node' (REQ-1471 hold). Not resubmitted; node suites (backend, shell, frontend) are proven on GitHub CI for this branch.


mtrXr2 continuation: my-aws py shards read: 1/4 753858844069851 SUCCESS, 2/4 480232485949150 SUCCESS, 3/4 397269624936292 SUCCESS, 4/4 863788017505339 FAILED (2 failed, 4739 passed, 27 skipped).
- 4/4 failures are test_the_shipped_shell_modules_import_on_a_python_before_3_14 and test_dropping_the_quotes_from_the_turn_annotation_reproduces_the_build_failure (app/agent/tests/unit/v295_app_shell_build_name_error_test.py): "no Python 3.13 interpreter" on the serverless runner. Environment, not product: the test is unchanged from origin/dev and fails loudly by design without 3.13; GitHub CI provides 3.13 via setup-python and sets INSPIRE_PRE_314_PYTHON. Same result on both task attempts; py is barred on my-gcp/my-adp so no other profile applies. Test not weakened.
- Proof for the 2 tests and the node suites (backend, shell, frontend) is GitHub CI for this branch (workflow_dispatch; push does not trigger scratch branches).
WAITING 50495711794 github read the run (gh api repos/amralieg/inspire/actions/runs/50495711794); all jobs success (incl. the 2 pre-3.14 tests and node suites) then write DONE with the pushed tip SHA, red then fix on scratch/c98_mtrXr2 and re-dispatch ci.yml
