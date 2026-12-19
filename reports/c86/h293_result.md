# h293 result (REQ-293)
REQ-293 FIXED origin/dev c873f7c8a. The fix (implement_keep_grouping: entity key refused in build, excluded in discovery and wizard; money_label_problems on cards and chart series; wizard reason line and discovery fallback) is already on dev (app/agent/agent/inspire_lib.py, test app/agent/tests/unit/p89_money_peers_test.py). Local run of that test file at c873f7c8a: 19 passed. No code change needed, none made.
Live acceptance (money-measure peer-comparison vibe rebuild publishes on a built MVP): NOT RUN. It needs an installed scratch App plus a discovery and MVP build session of hours; no run was submitted, no App, job, alert, dashboard or Genie space was created (D-33: nothing to delete). The row stays unproven live; the coordinator should queue it as a separate long-run lane.
Not worked on: the live walk, the GitHub CI node suites.
DONE 71b231ecc
