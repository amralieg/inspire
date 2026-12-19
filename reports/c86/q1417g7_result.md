# q1417g7 result (REQ-1417, High issue)

Step 1: origin/dev already satisfies the row. Fix 07445c892 (sessionHidden treats a missing __inspire_session table as no scope; other errors still throw) is an ancestor of origin/dev 0c118ff2a. Follow-ups a1318506b (only the App token's own read can say the table is missing; fail closed) and 404e8f3f6 are also on dev. Earlier builder: origin/scratch/c98_q1417 (040eea908) reached the same conclusion.
Closing grep: sessionHiddenUncached (backend/server.js) is the one scope read; the noSession branch is its only missing-table path.
Test at 0c118ff2a: node --test backend/test/sec02_at2_session_routes.test.js -> 41 tests, 41 pass, 0 fail (12 lines name REQ-1410). Run locally (no node-suite serverless run: CI hold D-G13-14). No code change, so no new fail-first test.
Step 3: NOT-WALKABLE here: REQ-1417 is the fix row; the symptom walk belongs to REQ-1410 (REQ-AUD-16: the walk is the last step on the final build). Nothing installed or created, nothing to delete under D-33.

REQ-1417 FIXED 0c118ff2a already on origin/dev (fix 07445c892); sec02_at2_session_routes.test.js 41/41 pass locally; NOT-WALKABLE (symptom walk is REQ-1410)
DONE 4d47f7804
