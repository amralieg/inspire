REQ-599 ALREADY-ON-DEV 2e9804aca (app: REQ-599 a new MVP App defaults to per-user access; APP_ACCESS_DEFAULT = 'user' at app/frontend/src/lib/implementWizard.js:224). Merged to dev; checked on origin/dev 6e18ce464.
REQ-599 ON-DEV: app/frontend/test/identityStep.test.mjs 5 pass / 0 fail on origin/dev (first test asserts APP_ACCESS_DEFAULT === 'user' and APP_ACCESS_CHOICES[0] === 'user'); same file with implementWizard.js and recommended.js taken from 2e9804aca^ (default 'sp'): 3 pass / 2 fail (red). app/backend/test/implementWizardApp.test.js 17 pass / 0 fail. noCompanyNames test pass.
T-599-01 NOT-WALKED: no live walk run (code-path and test proof only; walk scripts walk599.mjs already on dev).
Note (not changed): app/docs/AUTH_AND_UC_ARCHITECTURE.md:106 still says the default is 'sp'; stale doc, left for a docs pass.
DONE 3b12f26f5
