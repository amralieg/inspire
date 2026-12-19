REQ-442 ON-DEV: Calculate now button on every value-wizard page before Save is already on origin/dev 43b998d47 (CalculateValueDialog.jsx calculateNow, calcOff; fix commits d1051e322, 16c4fa830, 44bae8e3d, e60bb8d69). Local run on this branch (= origin/dev 43b998d47): app/frontend/test/ui/valueCalcNow.ui.test.mjs + rc6b_val.ui.test.mjs, 15 tests, 15 pass, 0 fail. Existing fail-first test commit 23f9cb0b9 (red before d1051e322); no new test needed.
REQ-442 live walk already PASS at both viewports (1440x900, 1280x800): build v1.6.2-rc.7 on 92c9a45ed, run 297383865472248 (my-uae), 0 console errors, 0 4xx/5xx (reports/c86/q442r5_result.md on scratch/c98_q442r5). Not re-walked here (NOT-WALKED; no new run, per G20 hold).
noCompanyNames.test.js: 11 pass, 0 fail. No App or app/agent change on this branch, so no notebook or build step. No App, job or dashboard created, nothing to clean (D-33).
APP: none (no code commit needed)
DONE 6b97330c4
