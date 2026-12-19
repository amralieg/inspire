# cr1383 result

REQ-1383 ALREADY-ON-DEV 2f36f696a app/backend/test/scopeDomains.test.js: 7 pass / 0 fail on origin/dev (43b998d47). Root cause of the W07_domains 502 on POST /api/inspire/domains/propose: a self-correcting model reply (several JSON objects with prose between) was unparsable. Fixed by 2f36f696a and 2b39ae85e (shared modelJson reader, REQ-070, BUG-C91-PROPOSE-502); retry-once from 2b75958d0 (BUG-C52-PROPOSE-502) stays.
Fail-first check: with scopeDomains.js restored from 2f36f696a^ the test "BUG-C91-PROPOSE-502: a reply that corrects itself ..." FAILS (6 pass / 1 fail); on origin/dev 7 pass / 0 fail. No new test needed, one already covers it.
Closing grep: every model-JSON reader (scopeDomains, wizPlanRoutes, docTranslate) uses backend/lib/modelJson.js.
noCompanyNames.test.js: 11 pass / 0 fail. No agent or UI change: notebooks and frontend untouched. No live walk (NOT-WALKED: no code change, G20 allows my-aws only); no App, job or alert created.
DONE f96613cc3
