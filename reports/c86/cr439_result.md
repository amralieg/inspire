REQ-439 ALREADY-ON-DEV 43b998d47 app/backend/test/valueTotals.test.js + valueTotalsMeasured.test.js + noCompanyNames.test.js: 36 tests, 36 pass, 0 fail (run locally on origin/dev 43b998d47). Covered: run total with calculated/estimated split and counts, all-runs total equals the sum of runs, fixed statement count across runs, per-kind totals. Card "How we got this number" is ValueHow.jsx, covered by app/frontend/test/ui/valueCardBoxes.ui.test.mjs and valueHowInputText.test.mjs (browser UI tests not re-run here; a live walk, q439r4, PASSED on dev earlier: commit 10e0ab965).
REQ-439 ON-DEV: commits c2647382d, 5ca8e0e13, 997cdadd5, 16e8cf647 on origin/dev. No code change needed; no app commit.
NOT-WALKED: no new live walk this session (not required, already walked at q439r4).
Apps/jobs/alerts created: none.
DONE d505ce65f
