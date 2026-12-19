# q1469 (REQ-1469) result

Base: origin/dev 11d51e68a. dev did not yet carry the product fix. Dev already carries the walker fixes (numbered run params, launch_pending, L03 wait), so only the product fix was taken from scratch/c98_q1469nsr8..10 (commit 4b10cdb7b).

- Root cause: the launch gate in main() copied only _NOTEBOOK_WIDGET_NAMES into the child run's parameters. The App's job-only params 20_readable_tables and 21_metadata_snapshot have no widget, so the child run never received them and inspire_check_person_reads refused: every installed-App discovery run ended with no use cases.
- Fix: _JOB_ONLY_PARAM_NAMES in inspire_lib.py, forwarded by the gate loop. Closing grep: `grep -n _NOTEBOOK_WIDGET_NAMES app/agent/agent/inspire_lib.py` shows the definition and the one reader in main() (now `_NOTEBOOK_WIDGET_NAMES + _JOB_ONLY_PARAM_NAMES`).
- Test: req593e_readable_tables_test.py::test_the_launcher_forwards_the_job_only_params_to_the_child_run. Before the fix: 1 failed, 3 passed (KeyError _JOB_ONLY_PARAM_NAMES). After: 4 passed. noCompanyNames all pass; cmp of the agent notebook ok; bundle script leaves no diff. Lines: src +3/-1 (plus regenerated notebooks), tests +14/-0.
- Not worked on: readiness/preview first-build generator classes (29 'no step reads params', UNRESOLVED_COLUMN, TABLE_OR_VIEW_NOT_FOUND). The earlier attempt found the failing first builds were already repaired, so no failing source was available; no code change for them.
- Live proof NOT done in this session: the walk of this fix on App inspire-c98-q1469ns (build rc.8) is run 813568777489772 on my-aws, owned by the q1469nsr10 chain; its App, schema, fixture grants and folder are that chain's D-33 cleanup. This session created no App, job, schema or folder.

REQ-1469 FIXED scratch/c98_q1469 (sha below) unit test fail-first/pass; live walk pending on run 813568777489772
WAITING 813568777489772 my-aws read results.json and walk.log in /Workspace/Users/amr.ali@databricks.com/walks/q1469ns_base/q1469nsr10_20261219T001108Z; if L03 passes, list readiness and preview runs of App SP 308d90a8, then clean up per D-33
