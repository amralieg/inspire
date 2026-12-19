REQ-1482 ALREADY-ON-DEV a06feaa7c (check added), febd13410 (merge train mtr148), origin/dev 5936e0b6b: app/agent/tests/unit/g1469d_generated_run_failures_test.py, 5 passed, 0 failed (local, python venv, pytest).
REQ-1482 root cause: the generated notebook validated the group_by setting and raised ValueError ("group_by is customer_name; this use case requires all"), so the notebook was wrong, not the App; the person's explicit Grouping wins.
REQ-1482 fix on dev: implement_group_by_rejection_problems (app/agent/agent/inspire_lib.py) refuses, before any run, a cell whose function raises, asserts or stops on a group_by comparison; wired into _implement_cell_problems. The test has a must-fail case (the rejecting cell is reported) and a must-keep case (a notebook that reads the widget and passes it to the group function gives no problem). It is red before a06feaa7c because the check does not exist there.
REQ-1482 live proof: NOT-WALKED (no code change; the class is refused at build time). No App, job, alert, dashboard or Genie space created.
Lines added/removed: src 0/0, tests 0/0.
DONE 5936e0b6b
