# devp04 result (REQ-199, REQ-210, REQ-213, REQ-214, REQ-225)

Python suite on origin/dev 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9, my-adp serverless, 3 shards (files: v120, v172, rc13, rc2, v146, v148, v161-v168, v179, v218, v219 tests; covers the tests named by each row's commits):
- shard 1/3 run 290234067296772
- shard 2/3 run 776490602490832
- shard 3/3 run 422733178596267

Rows are scored from these runs: REQ-199 (rc2_vibe_grouping_status), REQ-210 (rc2_fix_versioned_*, screen row: TESTS-PASS, walk at final build), REQ-213/REQ-225 (python suite failures named in the ledger), REQ-214 (rc2_vibe_scoreboard, v163, v148; screen row: TESTS-PASS, walk at final build).


devp04r1: runs 290234067296772, 776490602490832, 422733178596267 (my-adp) all INTERNAL_ERROR:FAILED, rc=-6 SIGABRT at collection, 0 tests run, 3 of 3 shards.
Root cause: psycopg[binary] aborts on the serverless image (REQ-1460); the runner dropped only files that textually mention psycopg, so rc2_fix_grouping_filter_test (imports v161_app_column_filters_test, which imports psycopg) still aborted the shard. Fix: drop_mentioning is now transitive; fail-first test test_a_signal_death_also_drops_files_that_import_a_dropped_test_file (fails on old runner, 24 passed on new).
Fix commit 2b08de07b10da0c5a8310f4329e3d0ef13fa28ae pushed; shards resubmitted on my-adp at that SHA: 1/3 346240053721693, 2/3 817634249439271, 3/3 318328996404848 (my-gcp not used, Governor 17).

## devp04r2 (continues devp04r1)

Findings (all on my-adp serverless):
- devp04r1's reruns 346240053721693, 817634249439271, 318328996404848 all ended SUCCESS but proved little: 98 + 182 + 80 = 360 tests of ~3500 selected. Root cause: the transitive psycopg drop (2b08de07b) matched every mention of a module name, so `inspire_lib` (which only names psycopg in a constant and imports it lazily at line 29408) dropped every test importing it: 214 of 251 files. Those runs are NOT counted as evidence for any row.
- Fix 543e3ac7d: drop matches real imports only (fail-first test_a_helper_that_only_names_or_lazily_imports_the_module_does_not_drop_the_tests_that_import_it: fails on old runner, 25 passed on new). Shard 1/3 run 106559651340138 then aborted rc=-6: v162_target_kpi_test lazily imports v149_impact_test -> v145_lakebase_test -> psycopg inside a test body.
- Fix da6228346: propagation follows imports at any indent (same test extended; fails on old runner). Drop is now 38 of 251 files (the real psycopg chain), 213 run.

Rows:
REQ-199 TESTS-PASS run 789425516322321 (my-adp, sha 543e3ac7d, 354 passed, files rc2_vibe_grouping_status*, rc2_fix_versioned*, rc2_vibe_scoreboard*, v163*, v148*); v163_admin_link_test imports the psycopg chain and is skipped (not proven here)
REQ-210 TESTS-PASS run 789425516322321 (rc2_fix_versioned_* in the 354), walk at final build (screen row)
REQ-214 TESTS-PASS run 789425516322321 (rc2_vibe_scoreboard, v148, v163 minus the skipped psycopg-chain file), walk at final build (screen row)
REQ-213 PENDING shard runs at da6228346 (shard 1/3 1026960354839986, rows run 503372123628702; shards 2/3 186161650166684 SUCCESS and 3/3 979660533394598 at 543e3ac7d)
REQ-225 PENDING same runs; v146, v162, v164, v166 files that import psycopg are skipped on this image and cannot be proven here

Not being worked on: live walks for REQ-210 and REQ-214 (final build), the psycopg-chain test files (skipped, REQ-1460), D-33 cleanup (no App, job or schema created).
WAITING 1026960354839986,503372123628702,979660533394598 my-adp read each task run output (databricks jobs get-run-output), confirm counts vs ~3300 expected and no SKIPPED loss beyond the 38, score REQ-213 and REQ-225 PASS/FAIL, fix any FAIL with a fail-first test, commit, push, then DONE
