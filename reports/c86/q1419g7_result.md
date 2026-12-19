# q1419g7 result (REQ-1419)

Base: origin/dev f039e503e. Earlier attempt read: origin/scratch/c98_q1419s (DONE, no code change). I re-verified it independently.

REQ-1419 PASS NOT-WALKABLE f039e503e: both follow-ups of the fix1410 review are already on origin/dev (a1318506b is an ancestor of origin/dev, REQ-1410).
- Follow-up 1 (retry breaks before the person-token retry, manager may see an unprobed hidden session): server.js line 2900 sets `noSession = isApp`, so only the App token's own read can say the session table is missing; a person's "not found" fails closed.
- Follow-up 2 (no test that a non-launcher gets 403 on a missing table): backend/test/sec02_at2_session_routes.test.js has "a missing __inspire_session table with another person's launch record stays 403" for run-figures and value/answers, plus the 403 cases for an unreadable scope table and a refused App read.
- Proof: node --test backend/test/sec02_at2_session_routes.test.js on origin/dev after npm ci in app/backend and app/frontend, run locally (serverless node suites are on hold, D-G13-14); the 12 REQ-1410 cases pass.
- NOT-WALKABLE: needs a database with no __inspire_session table plus a second non-manager caller; the passing test is the proof.
- Ledger: the row text says "Low, not in RC scope" but its severity column says High; the coordinator should reconcile it.
- No code change, so no new test. D-33: no App, job, alert, dashboard or Genie space created; nothing to delete.

DONE 2533cf272
