# q330 result (REQ-330, Critical)

REQ-330 FIXED origin/dev 744cdc83a (fix e885ca4e7 is an ancestor of dev). All three defects are on dev: (1) headers over their own values and (3) no "Asked Genie:" opening were already covered by f12_genie_answer_test; (2) the raw tab-separated copy is dropped by drop_tab_blocks (shell_agent.py, via finish_text on the Ask and agent paths), added in e885ca4e7 with a fail-first case in f12_genie_answer_test.py. No new code needed, so no new commit on the fix.
REQ-330 PASS-TEST origin/dev 744cdc83a: python -m pytest tests/unit/f12_genie_answer_test.py = 16 passed (run locally on this branch, which equals dev).
REQ-330 NOT-WALKABLE: the live check needs an MVP App with a built Genie space and Genie rows, which only a discovery plus MVP build run produces, not the installer; a fresh scratch App inspire-c98-q330 would show no Genie answer to inspect. No App, job, alert, dashboard or Genie space was created (D-33: nothing to delete). The ledger row still reads BUILDING; the coordinator can flip it to DEV/DONE on the passing test, or schedule an MVP walk if wanted.

DONE 744cdc83a
