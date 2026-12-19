# kreq285 (REQ-285, Critical: bulk "Mark done" merged records)
Earlier briefs devp06r3/r4/r5: no result file or branch on origin (nothing to continue).
REQ-285 FIXED scratch/c98_kreq285 3814bbfd0 origin/dev already satisfies the row: fix 1f06d5ba5 (status-only closed row and drawer say Reopen, not Unmerge) and ca84c3d24 (fixtures) are on origin/dev, merged via 6483fc9d9. Closing grep: git branch -r --contains ca84c3d24 lists origin/dev. No new code from this branch (0 src, 0 test lines added or removed).
REQ-285 PASS live walk already on a build containing the fix (ca84c3d24 is an ancestor of 338d5bad3): run 947230206482201 on my-aws, MVP App, desktop 1440x900 and laptop 1280x800, selected 2 rows, bulk Resolve + confirm, Merge tab stayed 0, 0 console errors, 0 4xx/5xx, shots REQ285_desktop.png and REQ285_laptop.png (reports/c86/c104w04r10_result.md). I did not re-walk: no new code.
Local re-run of c47_i46_reopen, undoLabel, unmergeUndo not possible here: ERR_MODULE_NOT_FOUND 'playwright' (no node_modules in this clone; serverless node suites are on hold, D-G13-14). Not a product failure; proof is the walk above plus GitHub CI on dev.
D-33: nothing created by this session (no App, job, schema).
DONE 9260370c3
Re-confirmed (second pass, no new code): fix 1f06d5ba5 and fixtures ca84c3d24 are ancestors of origin/dev (git branch -r --contains lists origin/dev); the live-walk commit 1e791caf4 (c104w04r10, PASS at 1440x900 and 1280x800) contains ca84c3d24 and is on origin/dev. Nothing created this session, so no D-33 cleanup.
DONE 9260370c3
