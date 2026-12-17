# c1262 (REQ-1262) port of fix/c84_int6high onto dev
f50e26bca C72-SELECTALL-NO-INFOGRAPHIC (selection makes one infographic per use case) PORTED 19c4e288f
0638d58a8 C72-INFOGRAPHIC-NOT-IN-DOCLIST (overall step keeps 3 cards) PORTED 7bec11f13
cdcf12a20 C78-AUD03-W05-TECHTABLE PORTED 641e9a3d6 (journey.mjs conflict resolved: kept dev's waitNextEnabled bound, added step names and includeExcluded; d2ScopeClassify + walkNextGate tests pass)
982d80de8 C78-DEV-RED-REDACT PORTED 14ea245af
16078ac35 C78-SETUP-STUB-CONNECTTIMEOUT PORTED d32a95018
997302d7a C78-CI-TMP-COLLISION PORTED 673628f35
053602565 REQ-593a SP_ALLOWED drop ALREADY-ON-DEV (cherry-pick empty; line absent on dev)
57f1137b5 C78-INSTALL-COMPUTE-WAIT PORTED b47e9f603
f90908b3b frontend dist rebuild: regenerated with npm run build instead of picked, c8f01bfbb
tricrit2 test test_a_deployment_that_succeeds_after_ten_minutes_is_still_deployed: un-skipped, FAILS on dev (verified), PASSES after; _deploy_once now waits 120 polls x 10 s = 20 min, 5778889ca
NEEDS-AMR: decided test test_a_deployment_that_never_finishes_fails_instead_of_saying_deployed (test_setup.py) asserts literal "after 5 minutes" with polls_to_succeed=99; it now errors (99 polls succeed under the 20 min limit). Not edited. Needs an Opus-approved change (polls_to_succeed above 120, literal "after 20 minutes").
Checks: noCompanyNames rc 0; notebook cmp ok; bundle script leaves no diff; installer test_setup.py 142 tests, 1 error (the NEEDS-AMR test above); full installer dir: 2 further import errors (test_req521, test_sec02: no pytest installed here, pre-existing, not run on serverless).
DONE c8f01bfbb
