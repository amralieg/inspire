REQ-048 ALREADY-ON-DEV 43462743e (dev 6e18ce464): app/agent/tests/unit/scheduled_refresh_hang_test.py, 6 passed on dev.
Red proof: with the sort-skip disabled in app/agent/agent/app_shell/result_history.txt (inspire_sample_covers guard in inspire_read_source), 2 failed (test_a_first_run_covering_every_record_reads_the_table_without_a_global_sort[30] and [500]), 4 passed; restored, 6 passed.
Fix: a First run whose limit covers every row skips ORDER BY hash + LIMIT; a use case past 3600 s gets session.interruptAll() and stops with a plain reason (inspire_run_use_case in the notebook).
Code path moved to the pinned result_history asset in 8e71393e0 (REQ-298); the test still guards it.
No code change, no new test needed (existing test already fails without the fix). Not walked live: 30M-row scheduled run (D-NO30M). No Apps, jobs, alerts, dashboards or Genie spaces created (D-33).
DONE_PLACEHOLDER
