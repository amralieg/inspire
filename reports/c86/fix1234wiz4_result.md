fix1234wiz4 (REQ-1234), builder of Inspire Coordinator 91. Profile my-gcp.
CAUSE of run 728266229092953 (INTERNAL_ERROR, both tasks rc=1): HARNESS. Walk stopped at the Classify step: the fixture schema holds only dev_* tables, which the App correctly excludes as "Dev, test or sandbox copy" (0 in, 11 out, "Switch at least two tables in to go on"), so Next stayed disabled for the 120 s wait and locator.click timed out. Console 0, page errors 0, 4xx/5xx 0. Not an App or platform fault; no App fix needed on this evidence.
HARNESS FIX: walk1234t.mjs includes all Excluded tables ([data-tree-list=out] Select all, Include selected) before Next on the Classify step (copy: reports/c86/fix1234wiz4_walk1234t.mjs).
FIX WALK resubmitted: run 560515129321500 on my-gcp, App inspire-c89-wiz2 (fix release scratch-c89_fix1234wiz2fix-fb9a204e2), both viewports, results /Workspace/Users/amr.ali@databricks.com/walks_c89_wiz2/fix_20261216T005111Z.
R9_fix_1440x900 BLOCKED waiting on run 560515129321500
R9_fix_1280x800 BLOCKED waiting on run 560515129321500
CLEANUP D-33 (my-gcp) NOT done, App needed until the walk is read: App inspire-c89-wiz2; folder /Workspace/Users/amr.ali@databricks.com/inspire-install-c89-wiz2; walk folder walks_c89_wiz2; schemas amrali_cat_02.c89_wiz2_data, c89_wiz2_inst, c89_wiz2_rel.
NOT worked on: other REQ rows; Medium or lower issues; cleanup.

WAITING 560515129321500 read results.json and shots (Haiku), record R9 rows, then D-33 cleanup
