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
c229r3-B-infra none: run 24658371566262 (my-aws) both attempts (tasks 214573122023730, 71436565931196) ran tests: v144* 2 failed, 345 passed, 0 skipped; not an infra error, no resubmit
c229r3-B-root-1 FAIL->fixed: sqlglot ParseError at "DESCRIBE HISTORY ... LIMIT 1" (Delta-only; product inspire_table_version in app/agent/agent/app_shell/result_history.txt:1872 sends it). The v144 DuckDB shim did not route it
c229r3-fix D-3 shim in v144_contract_test.py answers DESCRIBE HISTORY with one row {version: VERSION}; no assertion changed, test-only. Local DuckDB 2.0.1: v144 before 2 failed 95 passed, after 1 failed 96 passed. test_the_merge_carries_actions_on_a_sql_engine PASS locally
c229r3-B-root-2 FAIL test_a_table_from_before_the_action_columns_gets_them_on_a_sql_engine (v144_contract_test.py:311): product bug. inspire_merge_run (app_shell/result_history.txt ~4224-4330) never adds the action columns to a table that lacks them (inspire_add_required_columns gets `schema`, which excludes INSPIRE_ACTION_NAMES) and the merge SQL reads p.action_owner: DuckDB BinderException "Values list p does not have a column named action_owner" (Spark would fail the same way). The test also expects the message "Actions: added action_owner, action_status, ..." which exists nowhere in the product (git log -S shows only the import commit a0702cbcb)
c229r3-conflict decided test test_a_run_never_adds_the_action_columns_every_table_this_version_builds_has (v144_contract_test.py:105) asserts the opposite for tables lacking those columns (no ALTER ... ADD COLUMNS, no "Actions: added" message). The two decided tests cannot both pass; fixing the product means choosing one, and a decided test would change an assertion, so I did not. First file to look at: app/agent/agent/app_shell/result_history.txt (inspire_merge_run, add-columns step ~4330) then both tests; needs a coordinator decision
D-33: nothing created besides the runs.
c229r3c1-check REQ-229 BLOCKED-DECIDED, no run submitted (no new evidence a run could add; the conflict is in the test text). Both tests sit in app/agent/tests/unit/v144_contract_test.py and both come from the same import commit a0702cbcb (v1.3.0 sources), so neither is newer or more decided than the other:
  - test_a_run_never_adds_the_action_columns_every_table_this_version_builds_has (line 105): targets CORE+HISTORY (no action columns at all) must see NO "ALTER TABLE ... ADD COLUMNS" and NO "Actions: added" line.
  - test_a_table_from_before_the_action_columns_gets_them_on_a_sql_engine (line 311): a table with every action column dropped (the same shape: CORE+HISTORY) must get them, and the run must print "Actions: added action_owner, action_status, action_choice, action_due".
  Same input, opposite required output; no product behaviour passes both. The product (app_shell/result_history.txt:4330, inspire_add_required_columns on `schema`, which excludes INSPIRE_ACTION_NAMES) implements the first; "Actions: added" exists nowhere in product source (git log -S: only a0702cbcb).
  Not fixed: choosing either changes a decided test's assertion or the product contract, which the rules forbid for a builder. Decision needed from the coordinator: keep "never adds" (retire the line-311 test, it is the one failing on dev) or add the columns to old tables (invert the line-105 test, new product code in inspire_merge_run). Shim fixes already pushed (D-1, D-2, D-3) clear the other v144 failures: v144 before 2 failed, after 1 failed (this test).
D-33: nothing created (no App, job, alert, dashboard, Genie space, run).
BLOCKED-DECIDED v144 test_a_table_from_before_the_action_columns (line 311) vs test_a_run_never_adds_the_action_columns (line 105): identical input, opposite assertions, both from import commit a0702cbcb; coordinator must pick which contract stands
