REQ-048 ON-DEV fix commit 43462743e (scheduled refresh skips the full-table re-sort when the limit covers every row; a use case past one hour is interrupted and stops with a plain reason) is an ancestor of origin/dev 86ad7a2fa. Earlier result origin/scratch/c98_q048 (a60e0f6e9) reached the same finding. Missing on dev: nothing in code; the only gap is a live 30M-row timing.
REQ-048 PASS tests on dev 86ad7a2fa: tests/unit/scheduled_refresh_hang_test.py + tests/unit/c47pin_req048_scheduled_refresh_test.py = 8 passed (pytest, local venv); cmp app/agent/agent/dbx_inspire_ai_agent.ipynb app/dbx_inspire_ai_agent.ipynb identical. No code change needed, so no new test.
REQ-048 1440x900 NOT-WALKABLE no UI step exists: acceptance is a scheduled run of a ~30M-row use case finishing under its budget; D-NO30M (Amr, 11-15) excludes the 30M copy from scope. No screenshot taken; none is claimed.
REQ-048 1280x800 NOT-WALKABLE same reason as 1440x900.
Not proven: the 30M-row run time itself is unmeasured. The ledger note "reopened c27 20261202T2301Z orphan" gives no failing run id, so there is no new repro.
Created assets (D-33): none (no App, job, alert, dashboard or Genie space).
DONE 86ad7a2fa
