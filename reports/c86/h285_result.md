# h285 (REQ-285, Critical: bulk "Mark done" merged records)
REQ-285 FIXED scratch/c98_h285 dc1836acb origin/dev already satisfies the row: fix 1f06d5ba5 (status-only closed row and drawer say Reopen, not Unmerge) and fixtures/tests ca84c3d24 are ancestors of origin/dev (git merge-base --is-ancestor, all exit 0). No new code from this branch (0 src, 0 test lines added or removed).
REQ-285 PASS live walk on a build containing the fix (ca84c3d24 is an ancestor of walk commit 1e791caf4, both on origin/dev): run 947230206482201 on my-aws, MVP App, 1440x900 and 1280x800, 2 rows selected, bulk Resolve + confirm, Merge tab stayed 0, 0 console errors, 0 4xx/5xx, shots REQ285_desktop.png and REQ285_laptop.png (reports/c86/c104w04r10_result.md). Not re-walked: no new code. The wb01r3-r5 re-walk attempts were only waiting on an MVP build (WAITING runs 301380785122020, 975737009943953, 113796538078151); not continued, as the PASS above already covers the row.
Not worked on: re-walking on a fresh MVP build; ledger row status edit (coordinator).
D-33: nothing created by this session (no App, job, schema, dashboard).
DONE dc1836acb
