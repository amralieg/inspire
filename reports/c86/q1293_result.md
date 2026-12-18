# q1293 REQ-1293 result
REQ-1293 DUPLICATE scratch/c98_q1293 0ff89ebb9 superseded by REQ-1410 (same symptom: run-figures and value/answers 500 on a fresh session before __inspire_session exists; its live walk evidence is tracked on REQ-1410 and q1410r8 274f6fa83).
Fix already on origin/dev: 9afe45a15 (missing __inspire_session reads as an empty scope), guard tests 93c476225 and 9f8dee1b4 in app/backend/test/c92MissingTable500.test.js. The ledger SHA 25f2ef65e is not in the repo or mirror; 9afe45a15 is the landed fix. Closing grep: isMissingTableError is applied at the session-scope read in app/backend/server.js (C89-MISSINGTABLE-500), the only site.
Evidence: node --test backend/test/c92MissingTable500.test.js on 0ff89ebb9: 7 of 7 pass (run-figures 200 total 0, value/answers 200 empty, 10 other session GETs under 500, permission-denied still >= 400, launcher 200, non-launcher 403).
No code change, no install, no App, job or alert created (nothing to delete under D-33). No live walk here: duplicate of REQ-1410.
DONE 0ff89ebb9
