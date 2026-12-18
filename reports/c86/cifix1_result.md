# cifix1 result (REQ-1456, REQ-1454)

Fix: serverless_ci_runner.py now runs pytest with -v, -rfE, --junitxml, PYTHONFAULTHANDLER=1 and -X faulthandler, and raises with a summary (signal name, counts, failing tests from junit, last 200 lines); the run's error field and the notebook exit value carry it. serverless_ci.py prints it after --wait (run_report). Fail-first tests added to app/agent/tests/test_serverless_ci.py (16 passed locally).
Root cause of rc=-6: NOT isolated. With the new runner the same shard on my-gcp no longer aborts (rc=1, real counts), so the abort is gone under faulthandler/-v, but I did not A/B which setting removed it.
Proof run: py 1/4 my-gcp 107110342025550 (sha 84967f11, 1262 s): 3907 passed, 16 failed, 13 skipped. Failing tests, now visible: v172_message_interpolation_gate_test.py (several parametrized cases, e.g. test_a_probe_raise_that_quotes_a_model_reply_or_a_platform_message_fails_the_gate) and v180_kinds_registry_test.py::test_no_file_but_kinds_json_holds_a_copy_of_the_kind_list (git ls-files fails: snapshot has no .git). Full list is in the run's task error text.
NOT done: the 4x4 full launch (out of time budget). The 1/4 shard takes about 21 min, so a launch is needed, and the poll helper gave TIMEOUTPOLL after 30 min though the run had finished.
D-33: no App/job/alert/dashboard/Genie created.

cifix1-gcp-py-1of4 my-gcp 107110342025550 TERMINATED/FAILED 3907 passed 16 failed v172_message_interpolation_gate_test, v180_kinds_registry_test
cifix1-uae-py-1of4 my-uae 579408049995025 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-uae-py-2of4 my-uae 942764566484185 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-uae-py-3of4 my-uae 1089842469407405 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-uae-py-4of4 my-uae 595681373990489 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-aws-py-1of4 my-aws 310828277088031 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-aws-py-2of4 my-aws 420266442918327 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-aws-py-3of4 my-aws 142476887025689 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-aws-py-4of4 my-aws 1089419145174904 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-gcp-py-1of4 my-gcp 825436487895963 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-gcp-py-2of4 my-gcp 299238799574569 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-gcp-py-3of4 my-gcp 887521970960515 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-gcp-py-4of4 my-gcp 64734909489740 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-adp-py-1of4 my-adp 244779425981682 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-adp-py-2of4 my-adp 1080722518982577 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-adp-py-3of4 my-adp 281108065402534 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
cifix1-adp-py-4of4 my-adp 922672616853684 LAUNCHED (sha ea9f61e4c, py shard, --no-wait) counts/failing tests: pending, coordinator reads via run error text
Extra run 818916701217352 (my-gcp, my own sha 1fd6887b, unpushed duplicate fix) cancelled; duplicate commit dropped in favour of ea9f61e4c.
WAITING 579408049995025 942764566484185 1089842469407405 595681373990489 310828277088031 420266442918327 142476887025689 1089419145174904 825436487895963 299238799574569 887521970960515 64734909489740 244779425981682 1080722518982577 281108065402534 922672616853684 read each run's task error (carries SUMMARY, FAILING lines, tail); known from the 1/4 proof: v172/v180 failures (v180 = snapshot has no .git)
Follow-up (Governor D-G12-5(4): no new submits on my-adp / my-aws; none made after the launch above). Status read once:
my-aws 420266442918327 FAILED infrastructure rc=-6 SIGABRT in collection, 0 tests ran; my-aws 142476887025689 FAILED infrastructure (same rc=-6); my-aws 310828277088031 state not read (poll script error), my-aws 1089419145174904 RUNNING
my-adp 244779425981682, 1080722518982577, 281108065402534 FAILED infrastructure (same rc=-6, 0 tests ran); my-adp 922672616853684 RUNNING
Root cause of rc=-6 (faulthandler stack in my-aws 420266442918327): "Fatal Python error: Aborted" while pytest imports a test module, in psycopg/pq/__init__.py import_from_libpq (psycopg[binary]==3.3.6 in PIP_DEPS; native libpq load aborts on the aarch64 serverless image). It is the dependency, not a test. Fix not yet made: drop the [binary] pin from PIP_DEPS or deselect/skip modules importing psycopg, extend test_serverless_ci.py, relaunch only on my-gcp / my-uae.
Not read: my-uae and my-gcp 4x4 runs of this batch (not checked in this turn).
WAITING 1089419145174904 922672616853684 next: apply psycopg fix, relaunch on my-gcp/my-uae only
