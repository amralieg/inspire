# srv6 / v1479r5 result
Note: the v1479r2 result file (REQ-1479 walk) and this brief's srv6 task differ; the brief text is srv6, so this session ran the srv6 serverless proof. v1479r2 installer run 1006678915468266 (my-gcp) is SUCCESS; its walk was not started here (srv6 says do not touch Apps). Not worked on: the REQ-1479 walk300_408 walk.
Profile: my-aws (python only; the serverless hold bars my-gcp for CI and my-adp). Dev 6e18ce464db62cb4fe9cdb0b2a4e1c4f8f5fd4f3.
REQ-317 WAITING 13827170594901 my-aws 12 named files plus v161/v172/v198 globs dev 6e18ce464
REQ-333 WAITING 818955274519428 my-aws 5 files dev 6e18ce464
REQ-338 BLOCKED node suites (backend, frontend, shell): no new serverless node run allowed (D-G13-14 hold); prove on GitHub CI of the pushed branch, not submitted here
REQ-346 WAITING 898925667112882 my-aws rc2_choice_guard_test.py dev 6e18ce464
REQ-348 WAITING 500585837015217 my-aws 9 files dev 6e18ce464
REQ-374 WAITING 11769434101239 my-aws v154_req357_value_facts_test.py dev 6e18ce464
No App, job, alert, dashboard or Genie space created by me (D-33).
WAITING 13827170594901,818955274519428,898925667112882,500585837015217,11769434101239 my-aws read each run's output (passed/total, 0 failed 0 errors), rewrite the REQ lines as PASS|FAIL with counts, push, then DONE
