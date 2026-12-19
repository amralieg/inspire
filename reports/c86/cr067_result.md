REQ-067 ON-DEV: fix commits f151ab47f, 53f468dad, 603057533, d37f2fab8, 0cbee9dd8 are on origin/dev 6e18ce464. app/agent/tests/unit/v296_genie_money_parity_test.py + money_currency_split_test.py + v218_kpi_genie_parity_test.py: 110 passed (Python 3.13, pytest) on 6e18ce464.
REQ-067 RED-BEFORE-FIX: with shell_sql.py restored to f151ab47f~1 (all else at dev), v296_genie_money_parity_test.py gives 2 failed, 8 passed (test_a_named_filter_value_narrows_the_genie_query_to_the_same_rows_as_the_apps_filtered_kpi, test_the_genie_query_at_the_apps_default_window_matches_the_app_and_the_bounds_come_from_each_sync); file restored, tree clean. Must-keep cases pass on dev.
REQ-067 NOT-WALKED: no live walk (the row's walk is the coordinator's; the L-gen hard stop bars preview/readiness/MVP jobs).
APP none: no app or agent change; no apps, jobs, dashboards or Genie spaces created. noCompanyNames.test.js passes.
DONE 628f4265c
