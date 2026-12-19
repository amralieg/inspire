# f067 result (REQ-067)
REQ-067 ALREADY-FIXED-ON-DEV 5936e0b6b: fix commits f151ab47f, 53f468dad, 603057533, d37f2fab8, 0cbee9dd8 are on dev. Genie money total and count KPIs follow the App's closed-period, NULL-date and future-date rules; run total and App KPI read one money rule.
REQ-067 PASS-TESTS 5936e0b6b: v296_genie_money_parity_test.py, money_currency_split_test.py, v218_kpi_genie_parity_test.py under app/agent/tests/unit: 110 passed (Python 3.13, pytest, sqlglot, local).
REQ-067 RED-BEFORE-FIX: with shell_sql.py restored to f151ab47f~1 (all else at dev), v296_genie_money_parity_test.py: 2 failed, 8 passed (test_a_named_filter_value_narrows_the_genie_query_to_the_same_rows_as_the_apps_filtered_kpi, test_the_genie_query_at_the_apps_default_window_matches_the_app_and_the_bounds_come_from_each_sync); file restored, tree clean. No new test needed; same class already covered at every site.
REQ-067 NOTE: the "keep currencies apart" half is superseded by REQ-103 (DONE, walked live). Remaining half: Genie total equals KPI total for the same filters.
REQ-067 READY-TO-WALK: walks/walk_f067.mjs (1440x900 and 1280x800, console and 4xx/5xx capture, served hash check, KPI vs Genie total parity). Needs an EXISTING generated money App rebuilt through the MVP flow with a Genie space; no App assigned, none installed, none created.
Pre-push: noCompanyNames 11/11 pass; both notebook copies cmp-identical; bundle leaves no diff; notebook unchanged. No apps, jobs, dashboards or Genie spaces created (D-33: nothing to delete). Not worked: other REQ ids, ledger.
DONE c4ec86714
