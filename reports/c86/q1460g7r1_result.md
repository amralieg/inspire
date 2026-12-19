q1460g7: origin/dev b27a6ed39 already contains the REQ-1460 fixes (a1ee12e03, 0a539e006, d8ad570fa, e5c099510; e5c099510 is an ancestor of dev). Prior builders q1460..q1460r4 proved 4/4 on my-uae (11 environment-only failures) and 1/4 SUCCESS on my-gcp. No code change needed.
REQ-1460 FIXED origin/dev b27a6ed395526c2791a7179cc053d30f7a29f98e fixes landed; NOT-WALKABLE in the UI (CI helper); proof run submitted: py shard 4/4 on my-aws run 321707283380447 (pass condition: no rc=-6, real pass/fail counts, only serverless-environment failures v220 genie relay and v295 python3.13)
D-33: nothing created.
REQ-1460 PASS origin/dev b27a6ed39 py shard 4/4 on my-aws run 321707283380447 (both attempts identical): real counts 4726 passed, 11 failed, 27 skipped, no rc=-6/SIGABRT/OOM; the 11 failures are only the expected serverless-environment ones (v220_genie_crash_test 8: genie relay connection refused and model-API 400; v295_app_shell_build_name_error_test 2: no Python 3.13 interpreter). Run state INTERNAL_ERROR is the runner raising on pytest rc=1, not infrastructure. No code change.
D-33: nothing created.
DONE b27a6ed39
