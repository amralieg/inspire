REQ-178 ON-DEV: origin/dev 89c69dc31 already carries the fix tests 68f3b044d (backend/test/req178Grants.test.js) and 7a63ea0d1 (backend/test/req178NonOwnerGrant.test.js); run locally on the branch from origin/dev: 2 files, 8 tests, 8 pass, 0 fail (view-only audience grants, owner-only grants, non-owner refused with 403 before side effects, owner must-keep issues the grant with own token).
REQ-178 NOT-VERIFIED: the tests were not shown red on the commit before the fix (out of time budget); live walk NOT-WALKED; built-App SP distinct from host SP not walked.
No app code changed, no notebook regeneration needed.
BLOCKED out of time budget (2400s) before the fail-first check and noCompanyNames run; coordinator to decide.
BLOCKED time budget exhausted; REQ-178 on dev (89c69dc31), fail-first check not done, tip f4dc2b06b
