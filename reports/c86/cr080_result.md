# cr080 (REQ-080, 10M-record scale)
REQ-080 ALREADY-ON-DEV 19890938d (capped counts, per-run facts, Lakebase reads; origin/dev 6e18ce464). Tests: app/agent/tests/unit/c47pin_req080_test.py (2 pass), v166_run_facts_test.py and v144_app_data_test.py (with c47pin: 104 passed, 47 skipped: Lakebase tests need a real PostgreSQL, sqlglot absent locally). No code change: a test already covers each part, so no new test was added.
Not walked: live 10M build needs a 10M-row fixture (NOT-WALKED; no fixture on my-gcp, and generated-notebook jobs are under HARD STOP L-gen).
Created assets (D-33): none.
DONE 42e0800d1
