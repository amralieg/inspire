# q558n result (REQ-558, High feature)

Step 1: origin/dev (86ad7a2fa) already has the fix; the ledger row text (BUILDING, "not on dev", open sites implementRoutes.js:2605/:2613/:2827, Retry on a 422) is stale. Earlier result on the remote: scratch/c98_q558 (reports/c86/q558_result.md, DONE 92c9a45ed, tests only, live walk not run). Missing: only the live walk.
Code on dev: backend/implementRoutes.js:2848, :3074, :3482 (no date column answers 200 with period_days or one assumed year, period_assumed), backend/lib/valueYearly.js, groupingProfile.js:296, frontend/src/lib/valueWizard.js:16 (PERIOD_ASSUMED_NOTICE). Closing grep `grep -rn "no date column" backend frontend/src agent`: only comments, openapi prose, a plain-words scope label and the reason text in valueYearly.js:81; no 422 refusal site on the Kinds path.
Tests (local, this branch = origin/dev): c28NoDateValue + c25NoDate + valueYearlyRoutes = 25 tests, 25 pass, 0 fail; noCompanyNames 11/11 pass. No code change, so no fail-first test added (existing tests already cover it).

REQ-558 code PASS tests 25/25 on origin/dev 86ad7a2fa
REQ-558 1440x900 BLOCKED not walked: no scratch App with a finished run holding a table with no date column exists for this build
REQ-558 1280x800 BLOCKED not walked: same reason

Why not walked: the Kinds step walk (walkvaluenodata-style) needs (a) a scratch install of this build (wheels, release, installer) and (b) a finished discovery run with a use case on a no-date table. (b) takes far longer than the 1800 s budget and REQ-1088 forbids waiting; I started the wheel build and stopped it, no Apps, jobs or runs were created. No screenshots exist; none are claimed.
What is left for a walk session: install dev build on a my-* profile, run discovery on a table with no date column, then open Calculate value > Kinds at 1440x900 and 1280x800 and expect the assumed-one-year notice and no error alert.
Created assets (D-33): none.
BLOCKED live walk of REQ-558 needs a scratch install plus a finished discovery run on a no-date table, which exceeds the 1800 s budget; code and tests on origin/dev 86ad7a2fa pass
