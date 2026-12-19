REQ-634 ALREADY-ON-DEV f3ba17da7 (walk634 fold, T-DASH-01, alert and Genie checks) + 78a717e21 (generated-App import guard); origin/dev tip at check 43b998d47
REQ-634 ON-DEV: app/scripts/live_walk/test/walk634.test.mjs 24 pass / 0 fail (node --test); app/agent/tests/unit/v141_app_shell_test.py -k "runtime or import or install" 4 pass (the three REQ-634 import-guard tests plus one); noCompanyNames.test.js 11 pass / 0 fail
NOTE: full v141_app_shell_test.py is 112 pass / 1 fail: test_a_renamed_column_is_fixed_once_by_the_model_and_the_fix_is_kept (not a REQ-634 test, not touched, left as is)
NOT-WALKED: no live walk needed for this row (already covered by wk25r9 PASS at both viewports on v1.6.2-rc.9); no App, job, alert, dashboard or Genie space created
DONE 43b998d47
