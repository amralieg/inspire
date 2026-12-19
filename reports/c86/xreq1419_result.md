# xreq1419 result (REQ-1419)

Base: origin/dev 65749d6aa. Branch scratch/c98_xreq1419. No code change needed (0 lines added or removed in src and tests).

REQ-1419 NOT-WALKABLE a1318506b (already on origin/dev, ancestor check passed) Both follow-ups of the fix1410 review are on dev:
- Follow-up 1 (retry breaks before the person-token retry, a manager may see an unprobed hidden session): a1318506b sets noSession = isApp in app/backend/server.js (sessionHidden). A person's "not found" never means no-session, so it fails closed (403 for a non-launcher).
- Follow-up 2 (no test that a non-launcher gets 403 on a missing table): app/backend/test/sec02_at2_session_routes.test.js, for run-figures and value/answers: "a missing __inspire_session table with another person's launch record stays 403", "a session whose scope holds a table the person cannot read stays 403", "an App read refused (403) and the person's read saying not found does not set no-session: stays 403".
- Proof: node --test test/sec02_at2_session_routes.test.js in app/backend on this branch (npm ci in app/frontend and app/backend first): tests 41, pass 41, fail 0.
- NOT-WALKABLE: needs a database with a missing __inspire_session table and a second non-manager caller; the passing test is the proof.
- Ledger note: the row text says Low and "not in RC scope" but its severity column says High; the coordinator should reconcile the row.
- D-33: no App, job, alert, dashboard or Genie space was created; nothing to delete.

DONE e14ff1292
