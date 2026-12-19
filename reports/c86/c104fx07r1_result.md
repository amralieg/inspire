# c104fx07 result (REQ-1470, High issue)

Root cause: on build v1.6.2 the Genie build round could finish with a notebook that writes `value_at_stake` but defines no top-level
`VALUE_AT_STAKE_FORMULA`. Nothing checked that before the run: `_implement_cell_problems` had no formula check, and on the last round the
notebook went to the preview run anyway. The run then raised InspireOutcomeMissing in `inspire_merge_run`. The preview launcher
(`_implement_preview`) had no memory of that failure, so every later preview round, rebuild attempt or repeat launched the same notebook
again (10 FAILED runs of one job in an hour). Evidence: run 974910192767359 on my-aws, task run 58693837422335 (read-only).

Files changed (src): app/agent/agent/inspire_lib.py (+ the generated copies app/inspire_lib.py, the three notebooks in app/agent/agent and app/).
Class 1 (generator): new `implement_value_formula_problems(cells)` joins `_implement_cell_problems`, so a notebook that writes value_at_stake
(or a currency) with no top-level VALUE_AT_STAKE_FORMULA, or one holding a constant that is not a text with a {name:format} amount, goes back to
Genie with the rule and example. When no round is left it is not run at all: the build returns "did not run the notebook" with the check.
Class 2 (App loop): `_implement_preview` keeps the sha256 of the notebook text after a run that failed with InspireOutcomeMissing and, for the
same use case, path and text, launches nothing: it returns launched=False, repeat_blocked=True and the failing check, emitted as a failed
"Preview run" step so the user sees it. An edited notebook runs again.
Closing grep: every notebook cell check goes through `_implement_cell_problems` (single caller site `check_cells`), every preview launch goes
through `_implement_preview` (4 call sites, the guard is inside it): `grep -n "_implement_preview(" app/agent/agent/inspire_lib.py`.

Lines: src +62 -0 (inspire_lib.py; generated copies are mirrors), tests +66 -0 (v215_outcome_contract_test.py, no existing assertion edited).

Tests (fail before on origin/dev code, pass after; python app/agent/tests/unit/v215_outcome_contract_test.py):
- test_a_notebook_that_writes_value_at_stake_without_the_formula_is_refused_before_any_run
- test_the_cell_check_hands_genie_the_missing_formula
- test_a_notebook_whose_run_stopped_with_outcome_missing_is_not_launched_again_unchanged
Same file on origin/dev: 8 failed (these 3 plus 5 that already fail on dev: test_the_same_failure_twice_after_a_notebook_rebuild_stops_instead_of_a_third_attempt, test_a_different_failure_after_a_rebuild_and_a_repeated_retry_still_get_their_attempts, test_a_retry_the_model_picks_never_promises_the_rerun_will_fix_it_and_names_the_cause, test_the_same_check_failing_the_same_way_after_a_retry_stops_and_names_the_cause_instead_of_retrying, test_a_passing_platform_failure_still_offers_a_plain_retry). With the fix: the 3 new pass (`-k "formula or outcome_missing"`: 3 passed); the 5 above fail the same way as on dev; the full file was run before the last test edit with 20 passed and 6 failed (those 5 plus a test of mine since corrected).
Also: node --test backend/test/noCompanyNames.test.js 11/11 pass; cmp of the two agent notebooks identical; bundle script leaves no diff.
NOT done: v140_implement_test.py, v165_rank_rows_defined_test.py and req373_build_joins_test.py were started on both trees but not finished (the Arclet was at load 60+); the coordinator's serverless CI covers them. Not run: the frontend build (no UI change).

Proof state (my-adp, build v1.6.2-rc.9 dry-run from branch commit 66dfbc9ed, never published): wheels built through the pypi-proxy, dry-run release
leak scan 0 hits, installer job run 717387000003681 submitted on my-adp for the NEW scratch App inspire-c98-c104fx07 (catalog amrali_semunity).
Data fixture: schema amrali_semunity.c98_c104fx07_src with customers (100 rows), products (40), orders (1,200, a few very large orders over 120 days),
events (600), all with comments.
Created assets to delete before DONE (D-33): App inspire-c98-c104fx07 (once installed), schema amrali_semunity.c98_c104fx07_src, installer folder
/Users/<me>/c98c104fx07/v1.6.2-rc.9; any job the installer or the use-case build creates.
Rows still to walk: REQ-1470 preview run SUCCESS with a business output row on an anomaly use case at 1440x900 and 1280x800 (not started; needs the install).
REQ-1470 code+tests PASS (branch scratch/c98_c104fx07); REQ-1470 walk BLOCKED-until-install (not a refusal: waiting).

## c104fx07r1 continuation
Installer run 717387000003681 SUCCESS on my-adp: App inspire-c98-c104fx07 RUNNING (build v1.6.2-rc.9 dry-run from 66dfbc9ed). No job of the App service principal was running (active runs on the profile belong to other principals). Grants on the fixture schema made to the App service principal and to account users (scratch schema).
REQ-1470 walk BLOCKED-until-discovery (not a refusal: waiting). Walk run 140205232433636 on my-adp (journey.mjs --phase start, tables orders, customers, products of the fixture schema; results folder /Workspace/Users/amr.ali@databricks.com/c98walks/c104fx07r1_20261219T005540Z).
Created assets to delete before DONE (D-33): App inspire-c98-c104fx07, schema amrali_semunity.c98_c104fx07_src, installer folder /Users/<me>/c98c104fx07/v1.6.2-rc.9, the walk results folder, any Discover or build job of the session.
WAITING 140205232433636 my-adp when the walk run ends, export its results folder, read JOURNEY_SESSION, wait for the Discover run to finish, then run mvp.mjs on an anomaly use case of that session at desktop and laptop (preview run SUCCESS with a business output row), then delete the created assets and write DONE
