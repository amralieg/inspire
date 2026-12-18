# q1417 result (REQ-1417, High issue)

Step 1: origin/dev already satisfies the row. The fix commit 07445c892 (fix1410, sessionHidden treats a missing __inspire_session table as no scope, other errors still throw) is an ancestor of origin/dev 4b8715de2. Follow-ups a1318506b (only the App token's own read can say the table is missing; fail closed) and fix1410b (non-launcher, other-person launch record stays 403) are also on dev.
Closing grep: sessionHidden is the one scope read (backend/server.js, sessionHidden); isMissingTableError is its only missing-table branch; every refuseHiddenSession route goes through it.
Test on dev: node --test backend/test/sec02_at2_session_routes.test.js -> 41 tests, 41 pass, 0 fail (12 lines name REQ-1410: missing table answers 200 empty for the launcher, other scope read errors stay 500, non-launcher with a missing table answers 200, another person's launch record stays 403). Run locally at 4b8715de2. No code change was needed, so there is no new fail-first test.
Step 3: no live walk was run by this session (no install, no App, nothing to delete under D-33). The fresh-install symptom is the acceptance check of REQ-1410, whose ledger row records the live evidence (value/answers 200 at 1440x900 and 1280x800, q1410r8 274f6fa83; run-figures UNKNOWN not recorded). The fix row REQ-1417 is verified by the passing test above.

REQ-1417 FIXED 4b8715de2 already on origin/dev (fix 07445c892); sec02_at2_session_routes.test.js 41/41 pass locally; live walk not run here, symptom walk is REQ-1410 (q1410r8 274f6fa83)
DONE 4b8715de2
