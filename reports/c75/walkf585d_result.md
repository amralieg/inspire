Build v1.6.2 (c7841cd1b5); App inspire-c81-walkf585 https://inspire-c81-walkf585-8259555029405006.gcp.databricksapps.com; profile my-gcp.
R8B root cause (from run 39736384591397 shots and R8B_*.txt): the walk identity inspire_test_nonadmin had no SELECT on the scratch schema dev_c82 (schema grants were empty), so the wizard correctly showed "1 schema · 0 tables you can read" and kept Next locked; the walk also asserted Next only 3 s after the tick. Not a product defect.
Fix: granted USE_SCHEMA + SELECT on dev_c82 to the walk identity; walk585dev.mjs now polls Next up to 90 s (waitEnabled, goes red if Next stays locked; test added, 4 tests pass) and runs R9 on both viewports. Commit 5b8f56e7e.
Items 2,3,4,5,6,7,10 remain BLOCKED: no wizard UI surface (unchanged from walkf585c).
Cleanup NOT done yet: App inspire-c81-walkf585, install folder, schema dev_c82; the walk launches Discover runs: cancel them after reading R9_progress.txt.
WAITING 1077679861964746 (my-gcp) read results.json in /Workspace/Users/amr.ali@databricks.com/walks/c82dev2_20261215T120605Z; record R8B/R9 per viewport; cancel launched Discover runs; delete App, install folder, schema dev_c82
