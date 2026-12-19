# nb70 (REQ-578, Match Use Cases replaces Generate)
REQ-578 ON-DEV d5481ec67 test app/backend/test/c37bMatchPlan.test.js PASS (Match operation, Generate retired: ad5a002ca, e7b564e50; run with matchBRunPlanSettle + w79TwoRunning, 7/7)
REQ-578 FIXED ab6f8a00d test app/backend/test/d6RunPlans.test.js fail-before pass-after (root cause: every App of a workspace ticks the same run plan table, so one Start click made two job runs and the loser's cleanup dropped the winner's stage table, M578_12; fix: launchOne claims the queued row with one conditional UPDATE before launching). Before the fix "REQ-578: two Apps ticking one run plan table launch a queued run once" FAILS (24 pass, 1 fail); after: d6RunPlans + noCompanyNames 36/36. Closing grep: launchRun callers are runPlans.launchOne (fixed), wizPlanRoutes.start (one request, not timer-driven), matchRoutes (oneRun guard).
Earlier live walk of the same fix (not re-run here, no App install in scope): yreq578r6 rows M578_01..M578_13 PASS at 1440x900 only; 1280x800 was not walked.
Checks: noCompanyNames PASS; notebook cmp ok; bundle-agent-notebook leaves no diff. Node suites on GitHub CI: not cited (serverless node suites held, D-G13-14).
Created nothing (no App, job, alert, dashboard or Genie space); nothing to clean up.
DONE 52d376915
