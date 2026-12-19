# qtes: D-GATES (High issue)

Row (ledger.md of origin/dev b27a6ed39): freeze each full-gate checkout; record SHA/start/end/exit; full Python budget must exceed the measured 72 min (the wrapper default of 40 min caused exit143 at 41%).

Earlier attempts: no reports/c86/qtes*_result.md on any origin/scratch/c98_qtes* branch (none existed); git log origin/dev --grep D-GATES finds no commit.

Findings
- slot_run.sh (the 40 min wrapper named in the row) is not in the repo and not on this Arclet (find / found none): it is a coordinator-side tool, outside this branch's reach.
- In the repo, the gate path is app/scripts/serverless_ci.py: SHA pinned (full 40-hex, git archive snapshot, SHA in run name and parameters, covered by test_payload_is_serverless_and_pins_the_sha), shardable, per-test limit --timeout=600 retained. Its run timeout default was 3000 s for every suite, below the measured 72 min for the full py suite: the same defect class as the wrapper.
- Fix (every site): one table, SUITE_TIMEOUT_S = {"py": 5400} (72 min + 25%), other suites 3000; `--timeout` default None resolves through suite_timeout(); build_payload default uses DEFAULT_TIMEOUT_S. Closing grep for 3000: only DEFAULT_TIMEOUT_S remains in app/scripts/serverless_ci.py.
- Test: test_full_python_suite_budget_exceeds_the_measured_72_minutes in app/agent/tests/test_serverless_ci.py: fails before (1 failed, 24 passed), passes after (25 passed).

Not done: slot_run.sh itself (outside the repo): the coordinator must give its full py gate a budget above 72 min, or call serverless_ci.py with its new default. No xdist added (no benchmark shows a gain). Start/end/exit are in the Jobs run record; nothing new recorded.

D-GATES FIXED scratch/c98_qtes 3cabffceffb498d5766cf78d821f64221bff6e7d serverless_ci.py py budget 5400 s; fail-first test passes locally (25 passed); slot_run.sh part NOT-WALKABLE (outside repo, no UI)
DONE 3cabffceffb498d5766cf78d821f64221bff6e7d
