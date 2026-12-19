# xreq1417 result (REQ-1417, High issue)

Step 1: origin/dev (65749d6aa) already satisfies the row. Fix 07445c892 (sessionHidden treats a missing __inspire_session table as no scope; other errors still throw) is an ancestor of origin/dev. Follow-ups a1318506b and 404e8f3f6 (only the App token's own read can say the table is missing; fail closed) are also on dev. Earlier attempts q1417, q1417g7 and h1417 reached the same conclusion.
Closing grep: backend/server.js line 2900 (noSession branch, App read only) and line 2906 (other errors rethrown) are the only missing-table paths of the session scope read.
Test at 65749d6aa: node --test backend/test/sec02_at2_session_routes.test.js -> 41 tests, 41 pass, 0 fail (run locally; no serverless node run under hold D-G13-14). No code change, so no new fail-first test. Lines added/removed: src 0/0, tests 0/0.
Step 3: NOT-WALKABLE: REQ-1417 is the fix row; the symptom walk belongs to REQ-1410. Nothing installed or created, nothing to delete under D-33.

REQ-1417 FIXED 65749d6aa already on origin/dev (fix 07445c892); sec02_at2_session_routes.test.js 41/41 pass locally; NOT-WALKABLE (symptom walk is REQ-1410)
DONE 9451e28c5
