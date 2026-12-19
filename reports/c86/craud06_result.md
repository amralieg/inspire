REQ-AUD-06 ALREADY-ON-DEV 2e2943027 app/backend/test/req_aud06_three_person_cuj.test.js (1 test, 1 pass, 0 fail; run on origin/dev 43b998d47)
REQ-AUD-06 ON-DEV: test chains A builds, B runs then builds, C runs; each step answers 200, uses only the acting person's token, and no GRANT or GRANT MANAGE carries another person's token. No code change needed; no APP commit.
REQ-AUD-06 NOT-WALKED: a live walk needs three sign-ins and only one identity is available (ledger note C102 08:10Z).
DONE f3fb300c8
