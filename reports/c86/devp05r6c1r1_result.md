# devp05r6c1r1 result (carried from devp05r6c1) (build 504ec099b)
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
## devp05r6c1 continuation
Root cause of the 2 v144 failures (not the decided conflict, as first thought): the test engine shim _EngineSpark in v144_contract_test.py does not translate three Spark forms that sqlglot 30 leaves as is for DuckDB 2: timestamp_micros(n), ALTER TABLE .. SET TBLPROPERTIES, DESCRIBE HISTORY. Fixed in the shim only (no assertion, threshold or expected value touched); locally test_the_merge_carries_actions_on_a_sql_engine now passes (v144_contract 96 passed, 1 failed).
Remaining v144 failure test_a_table_from_before_the_action_columns_gets_them_on_a_sql_engine (v144:303): the merge reads action columns from a table that lacks them (BinderException: Values list "p" does not have a column named "action_owner"; real Spark errors the same) because the product no longer adds them, which the kept test v144:105 requires (D-G17-6 4d; v144:109 and v142_scd:263 assert "Actions: added" is never printed). Two decided tests contradict: BLOCKED-DECIDED, no assertion edited.
D-devp05r6c1-1: shim-only change to v144_contract_test.py _EngineSpark (timestamp_micros, SET TBLPROPERTIES, DESCRIBE HISTORY); no assertion, threshold or expected value altered; Opus reviewer APPROVE after one REJECT round (TZ and escape fixes); v144_contract 96 passed 1 failed under TZ=UTC and America/Los_Angeles. Revert if Amr picks another.
v230_app_publish_honesty_test.py:171 expects '0 to 1, or empty' refused; REQ-251 (inspire_lib.py:22016 _GENIE_ALLOWED_ALT_RE includes 'empty') reads it as '0 to 1': BLOCKED-DECIDED, no assertion edited.
Local (venv: pytest, duckdb 2.0.1, sqlglot 30.40.0): v230_genie_output_cap + v230_genie_relay_live_log + v230_app_publish_honesty = 36 passed, 1 failed (the REQ-251 one); the 16 serverless relay failures do not reproduce (loopback sandbox). rc2_fix_app_fit_companions + rc2_fix_use_case_views (REQ-238) = 27 passed.
REQ-229 BLOCKED-DECIDED build 504ec099b: shim fixed, v144_contract 96 passed 1 failed; the 1 is test_a_table_from_before_the_action_columns (v144:303) contradicting kept v144:105 (D-G17-6 4d); no assertion edited
REQ-230 BLOCKED-DECIDED build 504ec099b: v230 relay/output-cap 36 passed locally (serverless loopback failures do not reproduce); 1 failure v230_app_publish_honesty_test.py:171 expects '0 to 1, or empty' refused vs REQ-251 (inspire_lib.py:22016); no assertion edited
REQ-238 PASS local, py: rc2_fix_app_fit_companions + rc2_fix_use_case_views 27 passed, 0 failed (build 504ec099b); not a serverless run
REQ-232 WAITING GitHub CI run 50456666830 (ci.yml, branch scratch/c98_devp05r6c1, node backend suite); no serverless node run (hold D-C105-11)
REQ-241 WAITING GitHub CI run 50456666830 (backend and frontend suites); TESTS-PASS pending, walk at final build
REQ-251 not worked here beyond the v230 conflict above; REQ-1471 fix is on dev (9e9873b69) but I submitted no serverless node run
Pre-push: noCompanyNames 11 pass, cmp ok, bundle leaves no diff. Created no App, job, alert, dashboard or Genie space (D-33: nothing to delete). Scratch venv and folder are in my own work folder.
## devp05r6c1r1 continuation
GitHub CI run 50456666830 (branch scratch/c98_devp05r6c1, build 504ec099b) concluded failure; read by test title from the log. Failures are all outside this brief's rows, except the one REQ-230/REQ-251 conflict below:
- backend node suite: 4786 tests, 4776 pass, 7 fail (personReads, pluralText, repoRoot x2, req529DatabricksAiWording, showcaseRoutes, tabNames): none in a row file.
- python unit 9/10: 1 failed, 1851 passed: v230_app_publish_honesty_test.py::test_other_widgets_still_refuse_an_empty_default_and_an_unknown_range_form (line 178, same decided conflict with REQ-251 as before).
- python unit 6/10: 1 failed (rc3_build_warnings_test, not a row file); other 8 python shards green.
- frontend unit 3/6 liveWalkDryRun, browser 2/4 and 4/4 (d16CacheView, c29RunCard, c47ValueMapPhoneLabels, w63Scale600): not row files. "notebook, size, embed and leak checks" died on the runner's psycopg abort (infrastructure); frontend unit 1/6 and browser 1/4 have no test verdict (not read, not cited).
REQ-232 PASS GitHub CI run 50456666830 build 504ec099b: backend suite req178Grants 4/4, implementLiveVersion 12/12, implementAssetVibes 19/19 tests pass (matched per title in the log); the 7 failing backend tests are other files
REQ-241 TESTS-PASS GitHub CI run 50456666830 build 504ec099b: backend implementLiveVersion 12/12 + implementAssetVibes 19/19, frontend browser liveSideVersion.ui 4/4 pass; walk at final build
REQ-229 PARTIAL no v144 failure in any of the 10 python shards of run 50456666830 (CI image), but the log has no per-test counts for v144 so no count is claimed; local v144_contract 96 passed 1 failed (v144:303 vs kept v144:105, BLOCKED-DECIDED, see above)
REQ-230 BLOCKED-DECIDED CI confirms the one failure is v230_app_publish_honesty_test.py:178 ('0 to 1, or empty' refused) vs REQ-251 (inspire_lib.py:22016 accepts 'empty'); no assertion edited
REQ-238 PASS local 27 passed (rc2_fix_app_fit_companions + rc2_fix_use_case_views); no failure of either file in CI run 50456666830
REQ-251 BLOCKED-DECIDED same conflict as REQ-230; needs Amr to pick which decided test yields (D-devp05r6c1-2: none changed, left as recorded)
REQ-1471 fix on dev (9e9873b69); no serverless node run submitted (hold D-C105-11)
Created no App, job, alert, dashboard or Genie space (D-33: nothing to delete).
DONE b126d0e91
