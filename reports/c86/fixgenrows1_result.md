# fixgenrows1 (C93-GENAPP-ROWS0), branch fix/c93_fixgenrows1
ROOT CAUSE: walk-caused, not the App. A generated App lands in Genie full-screen by design (App.jsx landingOf -> 'genie'), so the walk counted rows on the Genie panel (0 rows, no tbody). T-APP-02 also clicked record-action buttons from Genie answers. After fix: T-APP-03 still failed once because the empty-state regex matched the bare word "empty"; also fixed.
FIX: openScreen.mjs (switches to Screen, EMPTY_STATE regex) used by walk634_gen.mjs; test/openScreen.test.mjs (3 cases; the 0-rows-without-openScreen case reproduces the failure). Closing grep: no other walk counts rows on '/' (grep "tbody tr, \[role=row\]" app/scripts/live_walk only hits walk634_gen.mjs). No App change needed.
G01 PASS T-APP-03 1440x900 rows/cards 27, no console errors or 4xx/5xx, run 289465475891442 (my-aws), commit 53e2035e1, App inspire-live-walk-sales-2 (read-only walk of the existing generated App, not a new one)
G02 PASS T-APP-03 1280x800 same run
G03 PASS T-APP-04 1440x900 first record opened (21100 chars), same run
G04 PASS T-APP-04 1280x800 same run
Earlier run 854519410192087 (commit ee5c818e9): T-APP-04 PASS, T-APP-03 FAIL on the "empty" regex only (led to the second fix).
NOTE: screenshots were deleted with the walk folders; served-asset hash not checked (walk was against an existing App, no new build). I did not create a new generated App (a full build is ~30 min); the rows ran on the existing one.
CLEANUP (D-33): created no Apps, jobs, alerts, dashboards, Genie spaces or schemas. Deleted my two workspace walk folders fixgenrows1_20261216T044126Z and fixgenrows1b_20261216T044453Z (rc 0). Did not touch inspire-live-walk-sales(-2).
NOT WORKED ON: other REQ rows, Medium or lower issues.
DONE dd2ff1c41
