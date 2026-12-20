REQ-329 and REQ-331: dev already carries both fixes (84bc0c25b group_by holds only the widget value, REQ-329; c8cd28e73 chosen grouping kept through a repair swap, REQ-331). Fail-first tests: app/agent/tests/unit/v329_grouping_wins_test.py, app/agent/tests/unit/req331_grouping_kept_test.py. Proof via GitHub CI on this branch (dev CI has no green run in the last 100 runs).
REQ-329 BLOCKED waiting on GitHub CI for scratch/c98_c116c2 (python agent suite)
REQ-331 BLOCKED waiting on GitHub CI for scratch/c98_c116c2 (python agent suite)
WAITING ci-run-pending github next: read the ci run for this branch, record PASS or FAIL per row
