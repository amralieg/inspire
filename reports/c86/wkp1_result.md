# wkp1 result (REQ-300, REQ-408 RfA half, REQ-1233, REQ-770)
Build: origin/dev d81b149f8 (agent v1.6.2). App zip built from it; assets rebuilt through the internal package proxy (public file host blocked, not worked around); release folder built with release.py; installer run 580589498432374 on my-gcp into new scratch App inspire-c98-wkp1 (the App did not exist before, so no job of its service principal was running).
REQ-1233 BLOCKED needs a built MVP: origin/scratch/c98_mvp766 is WAITING (Build MVP in progress), not DONE
Created (D-33, to delete before DONE): App inspire-c98-wkp1; fixture schema amrali_cat_02.c98_wkp1_fix (3 tables); installer schema in amrali_cat; workspace folders c98wkp1 and walks; any dbx_inspire_ai_* job.
Install run 580589498432374 TERMINATED SUCCESS: App https://inspire-c98-wkp1-8259555029405006.gcp.databricksapps.com (v1.6.2). Not yet proven: /api/defaults wizard-skipped flag (probe not run), served asset hash.
REQ-300 BLOCKED not walked yet: walk run 314063489610144 (walk300_408.mjs, both viewports) submitted, results folder /Workspace/Users/amr.ali@databricks.com/c98wkp1-walks/wkp1a_20261218T013748Z
REQ-408 BLOCKED not walked yet: same run 314063489610144 (Request access half)
REQ-770 BLOCKED not walked yet: needs a discovery session on the App first (journey start), then walk770.mjs --session <id>
Cleanup still owed (D-33): App inspire-c98-wkp1, schema amrali_cat_02.c98_wkp1_fix, installer schema in amrali_cat, workspace folders c98wkp1 and c98wkp1-walks, walk jobs.
WAITING 314063489610144 read results.json from the folder above, record REQ-300/408 PASS|FAIL, run journey start then walk770.mjs, then D-33 cleanup
