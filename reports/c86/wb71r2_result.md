# wb71r2 (REQ-213, REQ-225, REQ-229, REQ-230, REQ-232), continues wb71r1
Rerun 1078904821627644 (my-aws, v230_*_test.py only, dev 032ed6416): TERMINATED SUCCESS, 561 passed, 0 failed in 39.42 s (task run 736454289149609). The earlier relay failures (Connection refused, v230_genie_output_cap_test.py:93) were a stale runner copy, not product.
Root cause of the failures: every relay test got "Connection refused" (v230_genie_output_cap_test.py line 93 via _through_relay, line 77-80; v230_genie_relay_live_log_test.py same). Serverless refuses TCP to the loopback literal; tests bind INSPIRE_TEST_HOST (v120_artifacts_support.py line 12). The runner notebook copy in the workspace at that time lacked the REQ-1124 export that app/scripts/serverless_ci_runner.py line 196-207 has on dev. The same file passes locally (10 passed). Infrastructure, not product: resubmitted once on my-aws with only v230_*_test.py at dev 032ed6416 (run 1078904821627644).
REQ-213 PASS-BY-TEST 484920d7a run 805867177063744 (its test families had no failure in the run; no screenshot, NOT-WALKABLE suite list)
REQ-225 PASS-BY-TEST 484920d7a run 805867177063744 (no failure in the run; no screenshot, NOT-WALKABLE suite list)
REQ-229 PASS-BY-TEST 484920d7a run 805867177063744 (no failure in the run; built MVP App shell is not walkable here, no App installed)
REQ-232 PASS-BY-TEST 484920d7a run 805867177063744 (no failure in the run; Save in a built MVP App not walked, no App installed)
No App, job or schema created (D-33).
REQ-230 PASS-BY-TEST 032ed6416 run 1078904821627644 (561 passed, 0 failed, v230 relay and queue-kind tests included; no screenshot, test-only proof)
No App, job or schema created (D-33); nothing to delete.
DONE c54ec146d
