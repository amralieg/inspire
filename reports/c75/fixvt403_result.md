C75-VALUETOTALS-403 ALREADY-DONE origin/dev c7841cd1b contains fix commit 7641c6359 (sessionHidden in app/backend/server.js reads the scope as the App, then as the person; a read that fails both ways throws 503/500, never an empty scope that refuses with 403). Fail-first tests in app/backend/test/sec02_at2_session_routes.test.js (value, value/totals, value/estimates, run-figures, always-failing read): 29/29 pass on origin/dev locally.
OVERLAP check: no scratch/c80_fix025 branch on the remote yet (git ls-remote); nothing to compare.
Not done: no live walk, no code change.
ALREADY-DONE 7641c6359
