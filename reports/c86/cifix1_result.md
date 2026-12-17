# cifix1 result (REQ-1456, REQ-1454)

Fix: serverless_ci_runner.py now runs pytest with -v, -rfE, --junitxml, PYTHONFAULTHANDLER=1 and -X faulthandler, and raises with a summary (signal name, counts, failing tests from junit, last 200 lines); the run's error field and the notebook exit value carry it. serverless_ci.py prints it after --wait (run_report). Fail-first tests added to app/agent/tests/test_serverless_ci.py (16 passed locally).
Root cause of rc=-6: NOT isolated. With the new runner the same shard on my-gcp no longer aborts (rc=1, real counts), so the abort is gone under faulthandler/-v, but I did not A/B which setting removed it.
Proof run: py 1/4 my-gcp 107110342025550 (sha 84967f11, 1262 s): 3907 passed, 16 failed, 13 skipped. Failing tests, now visible: v172_message_interpolation_gate_test.py (several parametrized cases, e.g. test_a_probe_raise_that_quotes_a_model_reply_or_a_platform_message_fails_the_gate) and v180_kinds_registry_test.py::test_no_file_but_kinds_json_holds_a_copy_of_the_kind_list (git ls-files fails: snapshot has no .git). Full list is in the run's task error text.
NOT done: the 4x4 full launch (out of time budget). The 1/4 shard takes about 21 min, so a launch is needed, and the poll helper gave TIMEOUTPOLL after 30 min though the run had finished.
D-33: no App/job/alert/dashboard/Genie created.

cifix1-gcp-py-1of4 my-gcp 107110342025550 TERMINATED/FAILED 3907 passed 16 failed v172_message_interpolation_gate_test, v180_kinds_registry_test
WAITING none-launched next: launch 4 shards on my-uae, my-aws, my-gcp, my-adp with --no-wait using sha 84967f117b9b11ae008e340840cfc0bfd46c4f90
