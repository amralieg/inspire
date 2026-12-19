# devp04 result (REQ-199, REQ-210, REQ-213, REQ-214, REQ-225)

Python suite on origin/dev 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9, my-adp serverless, 3 shards (files: v120, v172, rc13, rc2, v146, v148, v161-v168, v179, v218, v219 tests; covers the tests named by each row's commits):
- shard 1/3 run 290234067296772
- shard 2/3 run 776490602490832
- shard 3/3 run 422733178596267

Rows are scored from these runs: REQ-199 (rc2_vibe_grouping_status), REQ-210 (rc2_fix_versioned_*, screen row: TESTS-PASS, walk at final build), REQ-213/REQ-225 (python suite failures named in the ledger), REQ-214 (rc2_vibe_scoreboard, v163, v148; screen row: TESTS-PASS, walk at final build).


devp04r1: runs 290234067296772, 776490602490832, 422733178596267 (my-adp) all INTERNAL_ERROR:FAILED, rc=-6 SIGABRT at collection, 0 tests run, 3 of 3 shards.
Root cause: psycopg[binary] aborts on the serverless image (REQ-1460); the runner dropped only files that textually mention psycopg, so rc2_fix_grouping_filter_test (imports v161_app_column_filters_test, which imports psycopg) still aborted the shard. Fix: drop_mentioning is now transitive; fail-first test test_a_signal_death_also_drops_files_that_import_a_dropped_test_file (fails on old runner, 24 passed on new).
Fix commit 2b08de07b10da0c5a8310f4329e3d0ef13fa28ae pushed; shards resubmitted on my-adp at that SHA: 1/3 346240053721693, 2/3 817634249439271, 3/3 318328996404848 (my-gcp not used, Governor 17).
WAITING 346240053721693,817634249439271,318328996404848 my-adp read the three shard outputs (databricks jobs get-run-output on each task run), score REQ-199, REQ-210, REQ-213, REQ-214, REQ-225 PASS/FAIL (REQ-210 and REQ-214 are screen rows: TESTS-PASS, walk at final build), fix any FAIL with a fail-first test, commit the row lines, push, then DONE
