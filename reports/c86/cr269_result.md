# cr269 (REQ-269, Critical)

REQ-269 ALREADY-ON-DEV 7f5b44821 (fix, shell_agent.py reads_sample/read_sample) with test 05d014a74 (app/agent/tests/unit/req269_genie_sample_scope_test.py), regenerate chore e283db877. Checked on origin/dev 13275e3df.
REQ-269 ON-DEV: req269_genie_sample_scope_test.py 3 pass on dev; red on 05d014a74 (shell_agent.py before the fix): 2 fail (result-table count, join) and 1 pass (whole-table must-keep). Neighbours f12_genie_answer_test, p88_forecast_scope_genie_test, rc2_ask_window_test, v294_genie_short_answer_test: 35 + 28 pass. noCompanyNames 11 pass. Both notebook copies cmp-identical, bundle script leaves no diff.
REQ-269 live walk NOT-WALKED: the row is covered by unit tests on dev; no code change in this branch, so no installed build to walk. Not verified: the dated Ask on a live forecast App after the rc.2-f install.
Assets created (D-33): none. APP: none (no code change).

DONE 3571b0da8
