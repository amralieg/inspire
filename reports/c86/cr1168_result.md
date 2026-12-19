REQ-1168 ON-DEV: fix merged in b71a83a17 (test commit d8241c422, env waits for c32Stab2 W1a-07 and hostedRun import probe; no assertion, threshold or expected value changed). On origin/dev 43b998d47: node --test hostedRun.test.js req593aAllowedReasons.test.js c32Stab2.test.js = 38 tests, 38 pass, 0 fail. noCompanyNames.test.js passes (leak scan). No code change needed, no APP commit. NOT-WALKED (test-only fix, no live proof needed).
Note: the earlier 3 c32Stab2 failures in this clone were only missing npm deps (express, react); fixed by npm ci in app/ and app/frontend/.
ALREADY-ON-DEV b71a83a17 hostedRun/req593aAllowedReasons/c32Stab2 38/38 pass
DONE 5ca939976
