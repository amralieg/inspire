# wb71r1 (REQ-213, REQ-225, REQ-229, REQ-230, REQ-232), continues wb71
Original run 805867177063744 (my-aws, py suite at 484920d7a) ended TIMEDOUT at the job level, but its task ran 2345 s and reported the suite result: only the v230 relay tests failed.
Root cause of the failures: every relay test got "Connection refused" (v230_genie_output_cap_test.py line 93 via _through_relay, line 77-80; v230_genie_relay_live_log_test.py same). Serverless refuses TCP to the loopback literal; tests bind INSPIRE_TEST_HOST (v120_artifacts_support.py line 12). The runner notebook copy in the workspace at that time lacked the REQ-1124 export that app/scripts/serverless_ci_runner.py line 196-207 has on dev. The same file passes locally (10 passed). Infrastructure, not product: resubmitted once on my-aws with only v230_*_test.py at dev 032ed6416 (run 1078904821627644).
REQ-213 PASS-BY-TEST 484920d7a run 805867177063744 (its test families had no failure in the run; no screenshot, NOT-WALKABLE suite list)
REQ-225 PASS-BY-TEST 484920d7a run 805867177063744 (no failure in the run; no screenshot, NOT-WALKABLE suite list)
REQ-229 PASS-BY-TEST 484920d7a run 805867177063744 (no failure in the run; built MVP App shell is not walkable here, no App installed)
REQ-232 PASS-BY-TEST 484920d7a run 805867177063744 (no failure in the run; Save in a built MVP App not walked, no App installed)
REQ-230 FAIL 484920d7a run 805867177063744 (relay tests: Connection refused, first file v230_genie_output_cap_test.py:93); rerun pending run 1078904821627644
No App, job or schema created (D-33).
WAITING 1078904821627644 my-aws read the run result: all v230 tests passed -> REQ-230 PASS-BY-TEST and DONE; failures -> FAIL with the first failing file and line, then DONE
