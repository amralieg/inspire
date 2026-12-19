# srv6r2 result (continues srv6r1; python rows verified from each run task output, 0 failed 0 errors)
Profile: my-aws (python only). Dev 6e18ce464db62cb4fe9cdb0b2a4e1c4f8f5fd4f3. No App, job, alert, dashboard or Genie space created (D-33 nothing to delete).
REQ-333 PASS 818955274519428 my-aws 5 files 42/42 (0 failed, 0 errors) dev 6e18ce464
REQ-338 BLOCKED node suites (backend, frontend, shell): serverless node runs held (D-G13-14); proof is GitHub CI of this pushed branch, run id in last line (queued, GitHub runner backlog); local result cr338 79ad64a64 is not evidence
REQ-346 PASS 898925667112882 my-aws rc2_choice_guard_test.py 9/9 (0 failed, 0 errors) dev 6e18ce464
REQ-348 PASS 500585837015217 my-aws 9 files 957/957 (0 failed, 0 errors, 1 warning) dev 6e18ce464
REQ-374 PASS 11769434101239 my-aws v154_req357_value_facts_test.py 25/25 (0 failed, 0 errors) dev 6e18ce464
WAITING 50520877017 github-ci read the ci run of scratch/c98_srv6r1 (same source tree as srv6r2; srv6r2's own run was not yet created at push) for backend, frontend and shell suites, write REQ-338 PASS|FAIL with passed/total, push, then DONE
