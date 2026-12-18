REQ-330 ON-DEV (parts 1 and 3): headers over their own values, one table, no "Asked Genie:" opening. 8406de71b and f12_genie_answer_test.py on origin/dev 13275e3df: 14 passed before the change; f12 + v211 + c47pin_req219 = 16 + 42 passed after.
REQ-330 part 2 (raw tab-separated dump after the table) was NOT on dev: drop_tables only read markdown tables. New test test_a_raw_tab_separated_dump_of_the_genie_rows_is_never_shown_after_the_table is red on dev (1 failed, 15 passed) and green with the fix; must-keep test_a_tab_separated_block_stays_when_there_are_no_genie_rows_to_show passes both ways.
Closing grep: finish_text -> drop_tables is the one gate for the Ask path (shell_core) and the agent path (shell_agent); drop_tab_blocks is called only from drop_tables.
APP 9d1f06bd2
Checks: noCompanyNames 11/11; embed check current; gen_notebooks current; bundle leaves no diff; both notebook copies cmp-identical, 5,899,670 B (< 6,000,000), cells ast.parse-clean. No UI change, no frontend build. Lines: src +17 -0, tests +14 -0.
LIVE WALK: NOT-WALKED (server text gate; proof is the unit tests, serverless CI run by the coordinator). No App, job, alert, dashboard or Genie space created.
DONE 9d1f06bd2
