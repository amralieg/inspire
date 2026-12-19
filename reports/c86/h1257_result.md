# h1257 result (REQ-1257, High)
Step 1: origin/dev already satisfies the row. The fix commit 7d8791396 (pdfLayout: 16 pages per browser pass, cached text widths, 3 style reads per element, 32 px priority-matrix label grid; w86Pdf600 extended) is an ancestor of origin/dev 32288d39c, merged by d23632f8a (c98_q1257, train E). The q1257 result recorded the fail-first: before the fix "layout took 2888 ms, before 2999 ms" FAILED; after, 3/3 pass including byte-for-byte layout equality of 664 pages. The 3000 ms bar and decided tests are untouched.
The ledger row for REQ-1257 on dev still says OPEN with the old fix806pdf text; the coordinator should mark it closed (this builder does not edit the ledger).
Local re-run of frontend/test/ui/w86Pdf600.ui.test.mjs here failed with ERR_MODULE_NOT_FOUND (browser deps are not installed on this Arclet). No serverless node run was submitted (CI hold D-G13-14). The coordinator should confirm it on GitHub CI for dev.
REQ-1257 NOT-WALKABLE 32288d39c the change is PDF layout speed with identical output, so there is no UI acceptance row. Proof is the w86Pdf600 timing test on dev, per q1257.
Workspace assets created: none (D-33). No code changed on this branch.
DONE 32288d39c
