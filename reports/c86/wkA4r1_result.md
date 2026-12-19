# wkA4 (REQ-664, REQ-666, REQ-667): live walks on my-uae

Build: dry-run v1.6.2-rc.9 of origin/dev 357905845 (setup wizard skipped: defaults endpoint). Installer run 806001318185324 SUCCESS. Scratch App inspire-c98-wka4 RUNNING (databricks apps get): https://inspire-c98-wka4-3642885996758754.14.azure.databricksapps.com, catalog inspire_01 (schema _inspire, existing), workspace folder c98wka4, base /Workspace/Users/amr.ali@databricks.com/c98wka4w.
Probe run 211155471862908 SUCCESS: App holds finished runs; run 179766009262652692 (15 use cases, docs 0 = no saved docs) is the walk target.
Walk run 1002853962394688 (my-uae serverless, walkc104w63.mjs --route /#/review/179766009262652692, results in /Workspace/Users/amr.ali@databricks.com/c98wka4w/wkA4walk_20261219T063821Z).
Prior art (my-gcp r5, older dev 9e34d22eb): 664/666/667 PASS; first attempts hit 403 on docs/save (App SP lacked CAN_MANAGE on the run output folder). If 403 recurs: grant CAN_MANAGE to the App SP on that folder and resubmit once.

Rows pending the walk result: REQ-664, REQ-666, REQ-667 (PDF check offline on files/ plus in-browser download).
Scratch to delete at the end (D-33): App inspire-c98-wka4, folders c98wka4 and c98wka4w, walk/probe runs.


Walk 1002853962394688 (SUCCESS, rows read): REQ-664 FAIL, REQ-666 FAIL, REQ-667 FAIL (all 5 rows x 2 viewports FAIL: 3x 502 POST /api/inspire/docs/save, 0 files ready / 3 failed). Error was HTTP 404 "parent folder .../inspire_output/live_walk/docs_179766009262652692 does not exist" (not a 403), in the walk identity home folder; the App SP d2a2a7c1-57da-42b8-9145-a1f7a9b15131 was not in that folder ACL. Fix tried: granted the App SP CAN_MANAGE on inspire_output (object 3808672602134312), then resubmitted once.
Resubmit run 108759047618913 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wka4w/wkA4r1_20261219T064725Z.
If the same 404 recurs: first file to look at is app/backend/implementRoutes.js docs/save (~line 3995, mkdirs answers ok but import 404s on the parent).
D-33 cleanup owed: App inspire-c98-wka4, folders c98wka4 and c98wka4w, runs 1002853962394688 211155471862908 108759047618913.

WAITING 108759047618913 my-uae export results from /Workspace/Users/amr.ali@databricks.com/c98wka4w/wkA4r1_20261219T064725Z, read rows and files/ (offline PDF vector and executive-summary checks), record per-row PASS/FAIL for REQ-664 REQ-666 REQ-667 (no second resubmit), then D-33 cleanup
