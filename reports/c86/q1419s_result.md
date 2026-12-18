# q1419s result (REQ-1419)

Base: origin/dev 0ff89ebb9. Branch scratch/c98_q1419s (no earlier scratch/c98_q1419 branch existed). No code change needed.

REQ-1419 FIXED-ON-DEV a1318506b NOT-WALKABLE. Both follow-ups of the fix1410 review are already on origin/dev:
- Follow-up 1 (the retry breaks before the person-token retry; a manager may see an unprobed hidden session): a1318506b "only the App token's own read can say the session table is missing". Now `noSession = isApp` (server.js sessionHidden): a person's "not found" never means no-session, so it fails closed (403 for a non-launcher; a manager with an empty scope stays visible by the existing UPG-01 rule).
- Follow-up 2 (no test that a non-launcher gets 403 on a missing table): backend/test/sec02_at2_session_routes.test.js has, for run-figures and value/answers, "a missing __inspire_session table with another person's launch record stays 403", "a session whose scope holds a table the person cannot read stays 403" and "an App read refused (403) and the person's read saying not found ... stays 403".
- Proof: `node --test backend/test/sec02_at2_session_routes.test.js` on origin/dev: 41 tests, 41 pass, 0 fail (12 REQ-1410 cases). Those tests need `npm ci` in app/backend and app/frontend first.
- NOT-WALKABLE: the case needs a database whose __inspire_session table is missing while a second non-manager person calls the route; the passing test above is the proof.
- Ledger note: the row text says Low and "not in RC scope" but its severity column says High; the coordinator should reconcile the row.
- D-33: no App, job, alert, dashboard or Genie space was created; nothing to delete.

DONE 9400074c6
