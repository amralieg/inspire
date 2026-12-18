REQ-070 on dev: already there = decided-test values (Step 16, D-C102-4), shell_redact sync, v198 size margin (notebook 5,869,782 bytes, margin 130,218 over the 100,000 floor), repoRoot/exactJson fixes. Missing = value-case goldens were stale, and 2 stale decided tests in appReads.test.js.
REQ-070 desktop-1440x900 BLOCKED not walkable: the row is a CI-green check, not a screen; proof is a green dev CI run
REQ-070 laptop-1280x800 BLOCKED not walkable: same reason
REQ-070 goldens PASS reqAud01dValueGoldens + reqAud01dDiscoverRows + noCompanyNames 19/19 locally; embed.py check current; bundle leaves no diff; commit d9381c857 (routes now emit assumed flag and row facts; fixtures, app_shell.b64 and notebooks regenerated with the repo's chain)
REQ-070 g4-focusJourney PASS 18/18 locally (CI fail 1/6 on run 50337176236 is load-flaky, did not reproduce)
REQ-070 appReads FAIL 2 stale decided tests: "must-exclude" and "REQ-418" in app/backend/test/appReads.test.js expect a 403 body of {error, unreadable}; routes now also send request:'person' and permissions[] (same cause and class as implementTableReads, approved on dev in D-C102-4). I did not edit them: it changes an expected value, and an earlier edit of this class was refused. Needs the same Opus-reviewed decision, then add permissions/request to the two expected bodies.
Not worked: Medium and below; full serverless CI (coordinator runs it); python suite.
BLOCKED two decided tests in appReads.test.js need the D-C102-4 decision before dev CI can be green
