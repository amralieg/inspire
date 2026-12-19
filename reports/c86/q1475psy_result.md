# q1475psy (REQ-1475)
REQ-1475 root cause: on the my-gcp image import psycopg aborts the interpreter (rc=-6); drop_unimportable then silently dropped every file mentioning psycopg, so a --files run ended "no test files left" and a whole-suite run was smaller but could end green. my-uae imports it fine (run 516917331899340: 510 passed).
REQ-1475 fix (step 2, dfb3121): runner probes `import psycopg` with faulthandler and prints rc, signal name, python, libc and stderr; a dropped file named by --files raises before pytest starts (module, import error, dropped list); a whole-suite run with drops raises after the run, so it is red. Tests: 2 new in app/agent/tests/test_serverless_ci.py (fail on dev: no import_probe/dropped_error); 26 pass locally.
REQ-1475 step 3 (image comparison, my-gcp probe output): PENDING, needs a my-gcp probe run; the my-gcp restriction on py suites means evidence comes from the probe line of an allowed profile or the old run. Not done yet.
REQ-1475 step 4 runs on my-uae at dfb3121: v140_implement_test.py run 28080426671620; test_serverless_ci.py run 1119910769472041. Counts pending.
Lines: src +33/-8 approx, tests +25/-0 approx (git diff --stat to confirm).
WAITING 28080426671620 my-uae read junit counts and probe line from both runs (28080426671620, 1119910769472041), record them, then do step 3 image comparison
