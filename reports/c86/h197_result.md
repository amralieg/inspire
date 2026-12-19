# h197 result (REQ-197)
Step 1: origin/dev (32288d39c) already satisfies the row. The fix e80ada8d6 (a failed build or Genie round restores the live scope views and re-grants) is an ancestor of origin/dev. No new code needed, so no fail-first test to add.
Test: app/agent/tests/unit/rc2_fix_failed_rebuild_test.py, 6 passed locally on this branch (same tree as origin/dev). It covers: failed build puts the live view back and re-grants; published App keeps new views; first build restores nothing; one save per build; non-view names untouched.
Earlier live walk (c104w01r12sr10, my-gcp): REQ-197 PASS. The wkA1r4 follow-up rows were BLOCKED only on MVP-build walks for other rows (REQ-179/210/214), not on 197.
Live walk not repeated: the failing state (a rebuild that fails to publish) cannot be produced on demand in the UI; the passing test is the proof.
Created for D-33: nothing (no App, job, schema or folder created).
REQ-197 NOT-WALKABLE 32288d39c satisfied on dev by e80ada8d6, 6/6 tests pass, earlier walk PASS
DONE 57bf6ceb8
