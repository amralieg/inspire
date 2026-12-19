# cr1164 (REQ-1164)

REQ-1164 ALREADY-ON-DEV 43b998d47 app/agent/tests/unit/v180_source_access_test.py + v220_access_models_test.py: 31 passed, 0 failed (pytest, run locally).
REQ-1164 ON-DEV: Discover records a source table the App cannot read as `tables_unreadable` plus `unreadable_reason` (inspire_lib.py `_unreadable_summary`, status "denied" only).
- must-fail: test_discover_names_who_cannot_read_a_table_and_keeps_going_for_the_readable_ones (a denied table gives tables_unreadable == [that table], the reason, and the grant statements).
- must-keep: test_discover_adds_no_reason_when_a_table_fails_for_another_cause (a non-permission failure gives no tables_unreadable).
- Cause of the walk593k R01 FAIL: the walk read `customers` before the revoke (09:40:04Z), so no table was denied. This is walk setup order, not product. No product change, so no APP commit.
- Closing grep: tables_unreadable is produced at one site (inspire_lib.py:8811) and consumed at 38977 and 43209. No other site builds it.
- noCompanyNames.test.js run from app/ : 11 pass, 0 fail. No agent or UI change, so no notebook regeneration and no frontend build.
- NOT-WALKED: the live R01 re-walk (revoke before run start, both viewports) was not run here. The brief limits live proof to my-gcp, and the G20 hard stop bars new runs on my-gcp. Walk order for the next walker: revoke first, start the run, then check tables_unreadable.

DONE 43b998d47
