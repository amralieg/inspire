# cr189 result (REQ-189, Critical)
REQ-189 ALREADY-ON-DEV fb6fad74e (P87 r2 as-of window, REQ-290; with c07927fb0 P87/P76 zero-run reason and 94b059e14/f8e36297e REQ-189 list/Data Filters card): origin/dev 6e18ce464; app/agent/tests/unit/p87_asof_window_test.py, p87_zero_run_reason_test.py, p84_group_column_test.py: 17 passed, 0 failed (pytest, 3 files). p87_asof_window_test is fail-first (a stored as-of never reached the money window before the fix), so no new test added.
REQ-189 NOT-WALKED: the full E2E walk (Start, Discover, Review, Build to a published App, Genie, vibe) needs Preview/MVP/Generate steps, which are BLOCKED on REQ-1481 to REQ-1485 (HARD STOP L-gen); no live run submitted, nothing created, so D-33 cleanup is empty.
No code change, so no notebook, UI or noCompanyNames check was needed.
DONE f814c8971
