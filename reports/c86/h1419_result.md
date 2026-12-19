# h1419 REQ-1419 (Opus review follow-ups of REQ-1410)
Step 1: origin/dev 32288d39c already satisfies both follow-ups; no code change.
- "breaks before the person-token retry, so a manager may see an unprobed hidden session": a1318506b (rev807, REQ-1410) made only the App's own read able to say the table is missing (noSession = isApp, server.js sessionHidden); a 403 or any other App read error falls through to the person read and then fails closed, never no-session. Test: sec02_at2_session_routes.test.js "an App read refused (403) and the person's read saying not found does not set no-session: stays 403" (both routes).
- "no test that a non-launcher gets 403 on a missing table": sec02_at2_session_routes.test.js "a missing __inspire_session table with another person's launch record stays 403" (run-figures and value/answers), added by 404e8f3f6 / aec49d941.
Proof: node --test backend/test/sec02_at2_session_routes.test.js on origin/dev 32288d39c: tests 41, pass 41, fail 0.
Step 3: NOT-WALKABLE: the case needs an install whose go/inspire database has no __inspire_session table plus a second person's launch record; the passing route tests are the proof. No App, job or other asset created (D-33: none to delete).
Not worked on: any other ledger row.
REQ-1419 NOT-WALKABLE 32288d39c already fixed on dev by a1318506b, 404e8f3f6, aec49d941; 41/41 passing
DONE 32288d39c
