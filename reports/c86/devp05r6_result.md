# devp05r5 result (carried from devp05r4) (build e32c4d162 = origin/dev)
Runs submitted on my-gcp, serverless, pinned to e32c4d1626f17b43967e56161967f394d1533fca (serverless_ci.py --no-wait):
- py 645478846239885: v144_*, v147_*, v149_*, v166_*, v197_*, v200_*, v203_*, v230_*, rc2_fix_use_case_views, rc2_fix_page_copy, req227_status_words (REQ-229, REQ-230, REQ-238)
- backend 959603354694205: req178Grants, implementLiveVersion, implementAssetVibes (REQ-232, REQ-241)
- frontend 96146309939014: liveSideVersion.ui (REQ-241, has a screen: record TESTS-PASS, walk at final build)
Rows pending the runs: REQ-229, REQ-230, REQ-232, REQ-238, REQ-241.
## devp05r1 continuation
my-gcp runs 645478846239885, 959603354694205, 96146309939014 all INTERNAL_ERROR:FAILED before any test ran (0 tests, infrastructure on my-gcp):
- py: Fatal Python error Aborted (rc=-6) importing psycopg/libpq during pytest collection
- backend: OSError [Errno 8] Exec format error: 'node'
- frontend: FileNotFoundError 'npm'
Resubmitted once on my-adp, same SHA e32c4d1626f17b43967e56161967f394d1533fca, same file globs:
- py 61699562172774 (REQ-229, REQ-230, REQ-238)
- backend 462199208168785 (REQ-232, REQ-241)
- frontend 578998606871385 (REQ-241 screen part, walk at final build)
Rows pending the runs: REQ-229, REQ-230, REQ-232, REQ-238, REQ-241.
## devp05r2 continuation
my-adp runs 61699562172774 (py), 462199208168785 (backend), 578998606871385 (frontend) all INTERNAL_ERROR:FAILED, 0 tests ran:
- py: Fatal Python error Aborted (rc=-6) in psycopg/pq import_from_libpq during collection (same as my-gcp)
- backend, frontend: FileNotFoundError 'npm' at `npm ci` (same on my-gcp): the runner probed only `node`
Root cause for npm: serverless_ci_runner.py fell back to the py shard only when node was missing; the image has node without npm. Fixed with suite_to_use (checks npm for shell/frontend, node for backend), fail-first test test_a_node_suite_falls_back_to_py_when_node_or_npm_is_missing (fails on 0ef95ad30^, passes after), closing grep `which(` shows one site. Commit 0ef95ad30.
Note: a frontend/backend run that falls back to the py shard does not prove the node tests; REQ-241 screen part stays unproven unless the run line says suite=frontend.
Resubmitted on my-adp at 0ef95ad30043e2019fa025ef197500ffb60da41a with the current runner (psycopg signal-drop retry included):
- py 249786083838534 (REQ-229, REQ-230, REQ-238)
- backend 86716373148060 (REQ-232, REQ-241)
- frontend 591435632751418 (REQ-241 screen part, walk at final build)
Rows pending the runs: REQ-229, REQ-230, REQ-232, REQ-238, REQ-241.
## devp05r3 continuation
my-adp runs 249786083838534 (py), 86716373148060 (backend), 591435632751418 (frontend) all INTERNAL_ERROR:FAILED, 0 tests ran:
- py: SIGABRT (rc=-6) collecting v197_app_ten_million_rows_test.py, which imports sibling v145_lakebase_test (not in the run) that imports psycopg; the runner's retry dropped only files mentioning psycopg by name, so it missed the transitive import.
- backend, frontend: runner fell back to the py shard (node/npm missing on the image), so the node globs matched nothing: "no test files selected". Not provable on this image: record NOT-PROVABLE if the my-aws run does the same.
Root cause fix: drop_mentioning in serverless_ci_runner.py now also drops files importing (transitively) a sibling module that mentions the module; one definition (closing grep: 3 call sites, all via it). Fail-first test test_a_signal_death_also_drops_files_that_import_a_sibling_test_module_that_mentions_the_module (fails before, 23 passed after, test_serverless_ci.py). noCompanyNames 11 pass; bundle leaves no diff. Commit fd1c055cc.
Resubmitted once on my-aws at fd1c055cc30edafcde79ca35c72fb53ffa73ea90:
- py 917731757930979 (REQ-229, REQ-230, REQ-238)
- backend 350322691759730 (REQ-232, REQ-241)
- frontend 812171277099367 (REQ-241 screen part, walk at final build)
Rows pending the runs: REQ-229, REQ-230, REQ-232, REQ-238, REQ-241.
## devp05r4 continuation
my-aws runs 917731757930979 (py), 350322691759730 (backend), 812171277099367 (frontend) all INTERNAL_ERROR:FAILED, 0 tests ran: RuntimeError "no test files selected" (serverless_ci_runner.py:181) in every task, no RESULT/suite counts.
- backend/frontend: the --files globs had no extension (req178Grants vs req178Grants.test.js), so they matched 0 files; and the image lacks node/npm (py fallback). NOT-PROVABLE on serverless. Governor D-C105-11: node suites on hold on every profile until REQ-1471; prove on GitHub CI instead.
- py: same globs match 53 files locally at fd1c055cc; resubmitted once on my-adp (see below).
## devp05r4 root cause for the py failure (second session on this branch)
Run 917731757930979 py also died "no test files selected" although the globs match 53 files locally. Cause: the uploaded snapshot (inspire_ci/snap/fd1c055cc.../repo.tgz, 348 KB, 270 entries, first entry audit-allowlist.json) held only app/scripts: serverless_ci.py --repo defaults to "." and `git archive` run from a subfolder archives that subtree; the SHA folder is then reused (upload skipped when it exists), so every later run at that SHA gets the same empty snapshot. Any twin run at fd1c055cc on any profile will fail the same way.
Fix: archive() resolves the work-tree root (rev-parse --show-toplevel) before git archive; bare test names (req178Grants, liveSideVersion.ui, rc2_fix_page_copy) now select name.test.js / name_test.py / test_name.py (_wants, one site, collect). Fail-first tests test_archive_from_a_subfolder_still_snapshots_the_whole_repo and test_a_bare_test_name_selects_its_test_file_in_every_suite (both failed before, 26 passed after in test_serverless_ci.py). Commit 9c485883c, merged with the twin's 8f72be89e.
REQ-232 NOT-PROVABLE backend suite on serverless (node/npm missing; hold D-C105-11); prove on GitHub CI for the pushed branch
REQ-241 NOT-PROVABLE backend and frontend suites on serverless (same); walk at final build
Resubmitted py once with the fixed archiver on my-aws at ba9fb93f17418c9218b2769698ecb4855fb7905d (snapshot 30.9 MB, whole repo): run 815321285277178 (REQ-229, REQ-230, REQ-238). No backend/frontend serverless run submitted (hold D-C105-11). Pre-push: noCompanyNames 11 pass, cmp ok, bundle leaves no diff, test_serverless_ci.py 26 pass. Created no App, job, alert, dashboard or Genie space (D-33: nothing to delete). A twin session also pushed to this branch; merged without force.
## devp05r5 continuation
## devp05r6 continuation
Run 815321285277178 (my-aws, py, ba9fb93f1) ran for real this time: 2 task attempts (1066719240045480, 520145273223756) both ended '19 failed, 2206 passed, 15 skipped' (~960s), identical lists. Tests ran, so the snapshot fix from devp05r4 works. Failure tail (8000 chars, 18 of 19 names visible; the 19th is cut off):
- v144_contract_test: 2 (test_the_merge_carries_actions_on_a_sql_engine, test_a_table_from_before_the_action_columns_gets_them_on_a_sql_engine): duckdb CatalogException 'Scalar Function with name timestam...' on the serverless duckdb build (the SQL uses current_timestamp). Ledger already records REQ-229 BLOCKED on a conflict between two decided v144 tests; no assertion edited.
- v230_genie_output_cap_test 6 and v230_genie_relay_live_log_test 10: URLError Connection refused / relay object None on serverless; the same 24 tests PASS locally (24 passed, 37s), so this is the serverless sandbox (loopback relay), not product.
- v230_app_publish_honesty_test::test_other_widgets_still_refuse_an_empty_default_and_an_unknown_range_form: fails in the serverless run and locally. Cause: REQ-251 (inspire_lib.py:22051 _GENIE_ALLOWED_ALT_RE) deliberately reads '0 to 1, or empty' as '0 to 1', but this older test expects it refused. A decided test against later decided behaviour; I did not edit the test (needs the Opus-approved path). First file: app/agent/tests/unit/v230_app_publish_honesty_test.py:171.
Not resubmitted: both attempts failed identically (deterministic), my-aws is the only allowed py profile, and a rerun cannot change the duckdb or loopback result.
REQ-229 FAIL run 815321285277178 (my-aws): v144_contract 2 failed (duckdb timestamp function), known decided-test conflict, 2206 other tests passed
REQ-230 FAIL run 815321285277178 (my-aws): v230_app_publish_honesty 1 real failure (stale vs REQ-251); 16 relay/output-cap failures are serverless loopback (24/24 pass locally, not proof)
REQ-238 NOT-PROVABLE run 815321285277178: run failed overall, 1 of 19 failure names is outside the visible tail so I cannot show none belongs to its files; no per-row counts available
REQ-232 NOT-PROVABLE backend suite on serverless (node/npm missing, hold D-C105-11); GitHub CI for this branch not yet cited
REQ-241 NOT-PROVABLE backend and frontend suites on serverless (same); walk at final build
Created no App, job, alert, dashboard or Genie space (D-33: nothing to delete).
BLOCKED REQ-229 and REQ-230 need a decided-test change (v144 pair; v230 publish-honesty vs REQ-251) approved by an Opus reviewer; REQ-232 and REQ-241 need a GitHub CI run for the pushed branch
