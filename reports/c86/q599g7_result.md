STEP1 REQ-599: already on origin/dev b27a6ed39. Fix is app 2e9804aca (merged eae647168): app/frontend/src/lib/implementWizard.js:224 APP_ACCESS_DEFAULT='user', used at :1385 and :2488; fail-first tests app/frontend/test/identityStep.test.mjs and app/backend/test/implementWizardApp.test.js. No code change needed.
Earlier builders: q599nr3 walked the demo on my-gcp and found the MVP wizard is never mounted in the read-only demo (not walkable there, no product bug); this row needs a screen, so per REQ-AUD-16 no walk now, test proof only.
Proof run: serverless backend suite, --files "*implementWizardApp*", sha b27a6ed39 (origin/dev), run id 161834983399032 on my-adp.
Created: nothing (no App, job, folder); D-33 n/a.
WAITING 161834983399032 my-adp read run result (serverless_ci.py output / databricks jobs get-run), record PASS or FAIL, then DONE
