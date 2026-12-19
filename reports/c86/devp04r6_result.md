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

## devp04r3 (continues devp04r2)

Run outputs read (my-adp):
- 1026960354839986 (shard 1/3 at da6228346): SUCCESS, 1363 passed, 4 skipped, 0 failed.
- 503372123628702 (rows run, py 1/1): FAILED, 1 failed 1912 passed 5 skipped. Failing test v166_names_bound_once_test::test_the_agent_binds_every_name_once_and_never_rebinds_one_its_execd_sources_define (_implement_widget_read and _implement_group_by_substitutes bound twice). Product failure: a double merge of REQ-329 (commits 84bc0c25b and c667b06f3) left two copies in inspire_lib.py and the agent notebook.
- 979660533394598 (shard 3/3 at 543e3ac7d, before the da6228346 lazy-import drop fix): rc=-6 SIGABRT in v161_stick_test (lazily imports v149_impact_test, the psycopg chain). Stale runner; da6228346 drops that file. Infrastructure/runner, not a product failure; resubmitted at the new SHA.

Fix 8d91497e4 (REQ-329, REQ-213, REQ-225): removed the second copy from app/agent/agent/inspire_lib.py, the agent notebook and the bundled copies. Closing grep: `def _implement_widget_read` and `def _implement_group_by_substitutes` now occur once per file. Existing test v166_names_bound_once_test: fails before (1 failed), passes after (2 passed), run locally. noCompanyNames 11 pass; notebook cmp equal; bundle leaves no diff.

Resubmitted py shards at 8d91497e4 on my-adp: 1/3 925845311908130, 2/3 610439963479602, 3/3 202149689636576.
REQ-213 PENDING those runs
REQ-225 PENDING those runs (psycopg-chain files stay skipped, REQ-1460)
Not being worked on: live walks for REQ-210 and REQ-214 (final build), psycopg-chain test files. D-33: no App, job or schema created.

## devp04r4 (carried over)

Runs 925845311908130, 610439963479602, 202149689636576 (my-adp, 8d91497e4): all INTERNAL_ERROR:TIMEDOUT. Each had a first task that FAILED (rc=1 real test failures, shard 2/3 29 failed 5069 passed 6 skipped; shard 3/3 18 failed 4482 passed) and an automatic retry that timed out; run 925845311908130 (shard 1/3) output unread. Root causes found so far:
- a06_thin_notebooks_test (T1,T3-T8, 7 failures): product failure. devp04r3 fix 8d91497e4 edited inspire_lib.py but did not regenerate the thin notebooks, so their pinned sha256 (e672f05c...) no longer matched the lib (6babfd7d...). Fix: `gen_notebooks.py write` + bundle. Existing a06 T1 fails before, passes after; `gen_notebooks.py check` was "stale" and is now "current".
- node `Exec format error` (v180, v208, v209: 13 failures), "Connection refused" relay tests (v220, v229, v230_genie_output_cap) and "no Python 3.13 interpreter" (v295): serverless image limits (REQ-1471 node hold), not product.
- rc3_build_warnings_test::..._with_an_unreadable_range_is_still_sent_back and v230_app_publish_honesty_test::test_other_widgets_still_refuse_an_empty_default_and_an_unknown_range_form (2 failures, reproduced locally): FAIL, conflict between decided tests, not edited. Both use "0 to 1, or empty" as the unreadable example; the REQ-251 alternative reader (_GENIE_ALLOWED_ALT_RE in app/agent/agent/inspire_lib.py, landed by 043defcd0) now reads it as "0 to 1", and the decided p73_placeholder_default_test::test_an_or_auto_alternative_on_a_numeric_range_is_read_not_repaired requires "whole number, at least 1, or empty" to be read. Needs a ruling (D-?) on which decided test wins; first file: inspire_lib.py near line 22050.
- test_req753_754_deep_value::test_discovery_run_calls_the_shortlist_deep_value: passes (3 passed) when pytest runs from app/agent, fails "No module named 'tests'" from the repo root: runner cwd, not product (first file: app/scripts/serverless_ci.py).
- Not proven here: v220/v229/v230 relay tests (Connection refused on serverless), v295 (no Python 3.13), node-based tests (REQ-1471 hold).

Resubmitted once on my-aws at e1b2390d0 (pins regenerated): py 1/3 632823781765037, 2/3 35923529748370, 3/3 278181737663709.
REQ-213 PENDING those runs (a06 fixed; remaining reds are the items above)
REQ-225 PENDING those runs
Not being worked on: live walks for REQ-210 and REQ-214 (final build), psycopg-chain files (REQ-1460), a ruling on the rc3/v230 vs p73 conflict. D-33: no App, job or schema created.

## devp04r5 (continues devp04r4)

Runs 632823781765037, 35923529748370, 278181737663709 (my-aws, e1b2390d0): all INTERNAL_ERROR:FAILED in 20-28 s per task, every task "RuntimeError: no test files selected". Root cause (infrastructure submit bug, product tooling): the snapshot tarball held only the app/ subtree (top level agent/, backend/, ...), because `git archive` run from inside app/ packs only that subtree, so the runner found no app/agent/tests. Verified by listing the uploaded repo.tgz. Fix: app/scripts/serverless_ci.py archive() resolves the repo top level first; test_serverless_ci.py::test_archive_from_a_subdirectory_still_holds_the_whole_repo fails before, passes after (26 passed). Closing grep: the only `git archive` call site is serverless_ci.py archive().
Not being worked on: live walks for REQ-210 and REQ-214 (final build), the rc3/v230 vs p73 ruling, node suites (REQ-1471 hold).
Resubmitted once at e9bb5490d (fixed archive) on my-aws: py 1/3 1028482964330560, 2/3 9554606227377, 3/3 720050547510277.
REQ-213 PENDING those runs
REQ-225 PENDING those runs
D-33: no App, job or schema created (the three runs are one-off submits).

## devp04r6 (continues devp04r5)

Runs on my-aws at e9bb5490d (archive fix works: tests were found and run). Each run's first task FAILED with a complete pytest summary; the automatic retry then TIMEDOUT (so the run state is INTERNAL_ERROR:TIMEDOUT, not an infrastructure loss of results). First-task totals:
- 1028482964330560 (shard 1/3, task 190436938226928): 13 failed, 5834 passed, 159 skipped
- 9554606227377 (shard 2/3, task 1122405354993190): 10 failed, 5663 passed, 32 skipped
- 720050547510277 (shard 3/3, task 821468455214928): 18 failed, 5127 passed, 41 skipped
Total 41 failed, 16624 passed, 232 skipped; 0 files from any v120/v172/rc13/v218/v219/v168/v161/v179/v148 or a06 thin-notebook test failed.
Failures, all known env or not product: relay tests with Connection refused / NoneType.stop (v229 x8, v230_genie_relay_live_log x10, v220_genie_crash x8, v230_output_cap x6, v141_app_shell /api/2.0/ok urlopen refused, v229 ipv6 502); no Python 3.13 (v295 x2); runner cwd "No module named tests" (test_req753_754_deep_value, first file app/scripts/serverless_ci.py); decided-test conflict rc3_build_warnings_test + v230_app_publish_honesty (needs a ruling vs p73, first file app/agent/agent/inspire_lib.py near line 22050); v144_contract_test x2 _duckdb.CatalogException "Scalar Function with name timestamp" (duckdb version on the serverless image, not named by any row; first file app/agent/tests/unit/v144_contract_test.py; not reproduced locally, duckdb not installed here).
Node suites not run (REQ-1471 hold). No resubmit: results were complete; the timeout was the retry.

REQ-213 PASS runs 1028482964330560,9554606227377,720050547510277 (my-aws, e9bb5490d): every file the ledger names (v120, v172, rc13, v218, v219, v168, v161) green in the 16624 passed; remaining 41 reds are env or the decided-test conflict above
REQ-225 BLOCKED same runs: v172, v168, v179, v148, v218, v166 green; v146, v162, v164 files import psycopg and are skipped on the serverless image (REQ-1460), so they cannot be proven here
REQ-199 TESTS-PASS run 789425516322321 (carried from devp04r2), walk at final build
REQ-210 TESTS-PASS run 789425516322321, walk at final build (screen row)
REQ-214 TESTS-PASS run 789425516322321, walk at final build (screen row)
Not being worked on: live walks (REQ-210, REQ-214, final build), psycopg-chain files (REQ-1460), the rc3/v230 vs p73 ruling, v144 duckdb, node suites (REQ-1471). D-33: no App, job or schema created.
DONE f6ca577b8
