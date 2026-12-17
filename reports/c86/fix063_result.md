# fix063 (REQ-063) result

Cause: neither a product regression nor a stale harness. The one red (test_a_rolled_back_app_keeps_the_title_its_saved_version_had)
came from the test environment lacking `sqlglot` (pinned in app/agent/requirements.txt, sqlglot==30.11.0). The product's check
on the first, fresh build then failed with "No module named 'sqlglot'", the implement loop asked the fake runner for a second
round, and its single queued result ran out: IndexError "pop from empty list" at line 121 (the fresh-build call, not the rollback).
The same IndexError appears with the v140 page builder, so it is not specific to this test.

Product or harness: neither. No code, test, notebook or bundle changed (diff is this file only), so no assertion, threshold or
expected value is altered and no notebook regeneration applies.

Diff summary: src 0, tests 0 lines; adds reports/c86/fix063_result.md.

Pass counts (venv with requirements incl. sqlglot==30.11.0, run from repo root):
- rc2_app_title_test.py: 10 passed (before installing sqlglot: 9 passed, 1 failed)
- rc2_app_without_genie_test.py (neighbour rc2 file): 2 passed
- v143_vibes_test.py -k "rollback or replay or saved": 21 passed

Note for the coordinator: the serverless/CI runner must install app/agent/requirements.txt; the reconciler's 9/10 reflects a runner missing sqlglot.
Apps, jobs, alerts, dashboards, Genie spaces created: none. Skipped destructive/outward steps: none.

DONE (this commit; sha reported to the coordinator)
