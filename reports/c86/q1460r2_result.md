# q1460 result (REQ-1460)

Row was OPEN on dev; dev had no serverless_ci helper at all (it lives on scratch/c98_cifix1, REQ-1456/1454). This branch merges cifix1 and adds the root-cause fix.
Root cause of rc=-6 on every py shard: psycopg[binary]==3.3.6 aborts the interpreter at import (libpq load) on the serverless image, so pytest dies during collection with 0 tests run.
Fix: serverless_ci_runner.drop_unimportable probes `import psycopg` in a child process; if it fails, test files mentioning psycopg are skipped and named in a SKIPPED line, and the rest of the shard runs. Closing grep: drop_unimportable has one definition (runner), one call site (main), one re-export (serverless_ci.py).
Tests (app/agent/tests/test_serverless_ci.py): test_modules_needing_a_native_import_that_aborts_are_dropped_not_run and test_importable_native_module_drops_nothing: both failed before (AttributeError), 18 passed after.
Pre-push: noCompanyNames 11 pass; notebook cmp identical; bundle leaves no diff.
D-33: nothing created.
REQ-1460 FIXED scratch/c98_q1460 a1ee12e03 psycopg-abort skip + cifix1 runner; unit tests 18 pass; NOT-WALKABLE in the UI (CI helper); proof = 4 py shards on my-aws at sha a1ee12e03: 1034430943441423 (1/4), 703654411427878 (2/4), 718619156453080 (3/4), 769054841403238 (4/4); pass condition: no rc=-6, each shard reports real pass/fail counts and a SKIPPED line naming the psycopg files
q1460r1 read of the 4 my-aws runs at a1ee12e03: no rc=-6 in any shard (psycopg abort fix holds). 2/4 (1457s) and 3/4 (2287s) reach real counts (14 failed each, 3901/4101 passed); failures are Connection refused in v229/v230 genie relay live tests (serverless network, environment), plus 3/4 AttributeError NoneType and a DuckDB CatalogException in v144_contract_test (not investigated). 1/4 TIMEDOUT (3065s). 4/4 rc=2: ModuleNotFoundError jsonschema at collection (real root cause: PIP_DEPS lacked jsonschema, ci.yml has it).
Fix: serverless_ci_runner.PIP_DEPS adds jsonschema==4.26.0. Test test_pip_deps_install_every_third_party_module_the_py_suite_imports failed before, 19 pass after. Closing grep: PIP_DEPS has one definition (runner), re-exported by serverless_ci.py.
Resubmitted on my-uae at 0a539e006: 4/4 = 711085826511119, 1/4 = 694059359519769. No SKIPPED line was seen in the my-aws outputs; check it in the new runs.
D-33: nothing created.
REQ-1460 FIXED scratch/c98_q1460r1 0a539e006 rc=-6 gone, jsonschema dep added; unresolved: 2/4 and 3/4 Connection-refused/DuckDB failures, 1/4 timeout
q1460r2 read of the my-uae runs at 0a539e006 (Haiku scout): no rc=-6, no collection error, no ModuleNotFoundError, no SKIPPED line (psycopg imports on my-uae, nothing to skip). 4/4: 17 failed, 4712 passed, 27 skipped in both attempts (INTERNAL_ERROR FAILED). 1/4: attempt 1 1 failed, 3882 passed, 12 skipped; attempt 2 TIMEDOUT.
Causes and fixes (serverless_ci_runner.py):
- 5x TypeError SubmitTask(max_retries) in test_split_upload: image has an older databricks-sdk; PIP_DEPS now pins databricks-sdk==0.112.0 and matplotlib==3.10.9 as ci.yml does.
- 3x git ls-files exit 128 (v180_kinds_registry, reports_catalog_literal): snapshot tarball has no .git; new init_git(root) indexes the tree after extract (one definition, one call in main, re-export in serverless_ci.py).
Tests (app/agent/tests/test_serverless_ci.py): test_pip_deps_install_every_third_party_module_the_py_suite_imports extended, test_init_git_indexes_an_extracted_snapshot_so_git_ls_files_works new; both failed before, 20 pass after. Pre-push: noCompanyNames 11 pass, notebook cmp identical, bundle no diff.
Not fixed (environment, not product): 9x URLError Connection refused (v220 genie relay live tests), 1x assert None (v220 relay), 2x no python3.13 interpreter (v295_app_shell_build_name_error_test).
REQ-1460 FIXED scratch/c98_q1460r2 d8ad570fa runner pins sdk/matplotlib and git-indexes snapshot; remaining failures are serverless-environment (network, python3.13)
Resubmitted on my-gcp at d8ad570fa (timeout 3600): 4/4 = 614437854836564, 1/4 = 444628968959172.
D-33: nothing created.
WAITING 614437854836564 my-gcp read RESULT counts of 614437854836564 (4/4) and 444628968959172 (1/4): confirm no rc=-6, no collection error, SubmitTask and git ls-files failures gone, then write DONE
