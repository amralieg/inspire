# c229 result (REQ-229)

Suite recipe: serverless_ci.py from scratch/c98_cifix1 (not on dev), --suite py --files globs, sha 087a94ab7 (dev), profile my-uae.
c229-A my-uae 519352098308398 SUBMITTED files v166*, v197* (8 files); counts pending
c229-B my-uae 592748985789176 SUBMITTED files v144*, v147*, v149* (12 files); counts pending
Note: brief says at most 3 files per run; the CI runner takes globs, so each run covers all files of the named versions. D-33: nothing created besides the runs.
WAITING 519352098308398 592748985789176 my-uae read each run's task error/summary (counts, FAILING lines); PASS with counts or FAIL with first file, then fix at root with fail-first test
c229r1 note: run A 519352098308398 (my-uae) task 1 SIGABRT in psycopg import (v166 file), retry task SUCCESS 265 passed 14 skipped; run B 592748985789176 tasks: v145/v149 SIGABRT in psycopg import (infra, resubmit once on my-aws), v144 2 FAILED 623 passed 1 skipped: test_the_merge_carries_actions_on_a_sql_engine, test_a_table_from_before_the_action_columns_gets_them_on_a_sql_engine (DuckDB lacks Spark timestamp_micros).
c229r1-fix D-1 test shim in v144_contract_test.py registers a timestamp_micros macro (no assertion changed; Opus review APPROVE)
c229r1-A my-aws 486968853155617 SUBMITTED v166* on 0ea855763 (resubmit after SIGABRT infra crash)
c229r1-B my-aws 139294748130991 SUBMITTED v144*, v145*, v149* on 0ea855763 (fix + resubmit after SIGABRT)
D-33: nothing created besides the runs.
c229r2-A PASS my-aws run 486968853155617 on 0ea855763: v166* 135 passed 13 skipped (attempt 0 SIGABRT psycopg import = infra, retry task SUCCESS)
c229r2-B-infra my-aws run 139294748130991 attempt 0 SIGABRT in psycopg import (infra); attempt 1 on 0ea855763: v144* 2 failed 728 passed 145 skipped
c229r2-B-root DuckDB ParserException at 'ALTER TABLE ... SET': the product sends Delta SET TBLPROPERTIES, the v144 test engine shim only routed ADD COLUMNS/DEEP CLONE/SHOW TBLPROPERTIES. Tests test_the_merge_carries_actions_on_a_sql_engine and test_a_table_from_before_the_action_columns_gets_them_on_a_sql_engine failed before the shim handled it
c229r2-fix D-2 shim in v144_contract_test.py records SET TBLPROPERTIES into the fake's props (no assertion changed; test-only, decided-test change approval: Opus review pending, record before DONE)
c229r2-B my-aws 24658371566262 SUBMITTED v144* on 24155b5b5 (fix commit)
D-33: nothing created besides the runs.
WAITING 24658371566262 my-aws read the run task output: PASS with counts if v144* all pass, else FAIL with first failing test; then write DONE 24155b5b5
