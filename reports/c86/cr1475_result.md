REQ-1475 ALREADY-ON-DEV 6664814b1 (merged 238e8e82f) app/agent/tests/test_serverless_ci.py: 47 passed, 0 failed on origin/dev 43b998d47
REQ-1475 ON-DEV: drop_mentioning (app/scripts/serverless_ci_runner.py) drops only files with an import/from/importorskip line for psycopg, so v140_implement_test.py (string 'psycopg[binary]==3.2.1' only) is kept; the 'no test files left' error no longer fires for it
REQ-1475 FAIL-FIRST: test_a_test_file_that_only_names_the_module_in_a_string_is_kept FAILS with the runner from 6664814b1^ (AssertionError, test_serverless_ci.py:196) and PASSES on dev; must-keep (test_str.py kept) and must-drop (import, from, importorskip dropped) are in the same test
APP none (no code change needed; no agent or UI change, so no notebook regeneration or frontend build)
LIVE not walked: serverless node and py runs are outside this row; proof is the local pytest of the runner tests
noCompanyNames.test.js run before push
DONE d5b082cb87754dbba6d42e7395862cf7724fc907
