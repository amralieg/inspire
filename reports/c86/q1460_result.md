# q1460 result (REQ-1460)

Row was OPEN on dev; dev had no serverless_ci helper at all (it lives on scratch/c98_cifix1, REQ-1456/1454). This branch merges cifix1 and adds the root-cause fix.
Root cause of rc=-6 on every py shard: psycopg[binary]==3.3.6 aborts the interpreter at import (libpq load) on the serverless image, so pytest dies during collection with 0 tests run.
Fix: serverless_ci_runner.drop_unimportable probes `import psycopg` in a child process; if it fails, test files mentioning psycopg are skipped and named in a SKIPPED line, and the rest of the shard runs. Closing grep: drop_unimportable has one definition (runner), one call site (main), one re-export (serverless_ci.py).
Tests (app/agent/tests/test_serverless_ci.py): test_modules_needing_a_native_import_that_aborts_are_dropped_not_run and test_importable_native_module_drops_nothing: both failed before (AttributeError), 18 passed after.
Pre-push: noCompanyNames 11 pass; notebook cmp identical; bundle leaves no diff.
D-33: nothing created.
REQ-1460 FIXED scratch/c98_q1460 a1ee12e03 psycopg-abort skip + cifix1 runner; unit tests 18 pass; NOT-WALKABLE in the UI (CI helper); proof = 4 py shards on my-aws at sha a1ee12e03: 1034430943441423 (1/4), 703654411427878 (2/4), 718619156453080 (3/4), 769054841403238 (4/4); pass condition: no rc=-6, each shard reports real pass/fail counts and a SKIPPED line naming the psycopg files
WAITING 1034430943441423 my-aws read each of the 4 runs' task error/output (RESULT line counts, SKIPPED line); any rc=-6 means FAIL and needs a new look at the abort; then write the final DONE line
