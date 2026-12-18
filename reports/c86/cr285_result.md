REQ-285 ON-DEV: fix present on origin/dev 13275e3df (status-only Done never reads as Merge; only a default choice stands in for its status: shell_sql.default_choice, records.js; undo word Reopen vs Unmerge: KindParts.jsx, Records.jsx). Dev commits: 1f06d5ba5, ca84c3d24; ledger fix a6f611c6f (INT2) content present.
REQ-285 TESTS PASS: app/agent/tests/unit/rc2_fix_bulk_done_test.py 6/6 pass; app_shell/web/test/rc2_bulk_done.test.mjs 4/4 pass.
REQ-285 FAIL-FIRST PASS: with shell_sql.default_choice forced to return True (pre-fix behaviour) rc2_fix_bulk_done_test.py is 4 failed / 2 passed; restored, 6/6 green. No new test needed, no code change, no notebook or UI rebuild.
REQ-285 NOT-WALKED: live walk not run (row does not need one; test covers the Merge-tab count 2 stays 2 on the entity fixture). No Apps, jobs, alerts, dashboards or Genie spaces created.
Note: clone was rate-limited; repo seeded from a sibling local clone, then fetched dev.
DONE 4b771b841
