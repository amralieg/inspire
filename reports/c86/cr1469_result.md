# cr1469 result (REQ-1469)

REQ-1469 ALREADY-ON-DEV a06feaa7c (with 77bd37ab8, 974c21edc, c466edc32; dev tip 43b998d47): every error class in the row has a guard on dev and a test.
- 'Settings: no step ... reads' (6 of 11): REQ-1467 guard counts inspire_accepted reads (v1467_acceptance_contract_test.py) and c466edc32 never relaunches an unchanged notebook that stopped on it (v215_outcome_contract_test.py::test_a_notebook_whose_run_stopped_on_the_unread_settings_guard_is_not_launched_again_unchanged: red on c466edc32^, green on dev).
- InspireOutcomeMissing: 974c21edc, static check implement_outcome_contract_problems plus the repeat stop (same v215 file).
- UNRESOLVED_COLUMN and INSUFFICIENT_PERMISSIONS: _IMPLEMENT_MISSING_COLUMN_RE and _IMPLEMENT_TABLE_DENIED_RE / implement_denial_catch_problems classify them before a rerun (v140_implement_test.py, v154_self_heal_test.py, v207_shell_plain_errors_test.py cover both strings).
- Launcher params: 77bd37ab8 forwards 20_readable_tables and 21_metadata_snapshot (req593e_readable_tables_test.py); g1469d a06feaa7c adds denominator, formula and group_by checks (g1469d_generated_run_failures_test.py).
Local tests (py3.12 and 3.11): g1469d + v1467 + req593e = 14 passed. v215_outcome_contract_test.py = 22 passed, 5 failed; the same 5 fail on 974c21edc^ and on dev before c466edc32 (repeat-stop 'locked_targets' cases, not the unread-settings case), so they are not caused by this row and I did not touch them.
noCompanyNames 11/11; notebook copies cmp-identical; bundle leaves no diff.
No code change, so no APP commit.

NOT-WALKED: the row's acceptance (readiness and preview SUCCESS 3 of 3 on two profiles) needs a live run; the HARD STOP forbids creating an App and q1469r2 (my-aws) already found other readiness classes (jellyfish module, invalid segment_or_item) that are not the ones in this row.
Not worked on: the 5 failing v215 tests, those other readiness classes, any live walk.
D-33: created no App, job, alert, dashboard or Genie space.
DONE 43b998d47
