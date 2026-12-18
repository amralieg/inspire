# q147n: REQ-147 (High)

On dev (86ad7a2fa): zero-money publish 4e54a9aed, zero-state note 266a80226, zero-result panel e29f8a058, metadata-read fixes, and the REQ-181 validator fix (reads the business output table). Missing on dev: no code. Missing as proof: a live walk on a dev build. The ledger's LIVE-PASS rows (REQ-181, REQ-186) name rc7 SHAs 67f00dcb9 and b53dcdb64, which are not in the dev repo history.

REQ-147 1440x900 BLOCKED not walked: the acceptance is a ~93 min N01-U01 MVP build on the walk lead's data-filter dataset, which no scratch App has. No App, job or run created (D-33: nothing to delete).
REQ-147 1280x800 BLOCKED not walked: same reason.
REQ-147 code evidence PASS: on 86ad7a2fa, tests/unit/rc2_zero_drivers_test.py, rc13_zero_state_test.py, rc2_zero_chart_test.py: 32 passed, 1 skipped (local run, not serverless; not live proof). Earlier result origin/scratch/c98_q147 e58b555f3 reached the same conclusion on 3f3ff4b92.
Coordinator decides whether the rc7 live passes plus these tests close the row; ledger row stays OPEN until then. No code change.
BLOCKED live walk of REQ-147 needs the walk lead's data-filter dataset and a ~93 min build on a dev build; none available to a scratch App
