# wkA4 (REQ-664, REQ-666, REQ-667): live walks on my-uae

Build: dry-run v1.6.2-rc.9 of origin/dev 357905845 (setup wizard skipped: defaults endpoint). Installer run 806001318185324 SUCCESS. Scratch App inspire-c98-wka4 RUNNING (databricks apps get): https://inspire-c98-wka4-3642885996758754.14.azure.databricksapps.com, catalog inspire_01 (schema _inspire, existing), workspace folder c98wka4, base /Workspace/Users/amr.ali@databricks.com/c98wka4w.
Probe run 211155471862908 SUCCESS: App holds finished runs; run 179766009262652692 (15 use cases, docs 0 = no saved docs) is the walk target.
Walk run 1002853962394688 (my-uae serverless, walkc104w63.mjs --route /#/review/179766009262652692, results in /Workspace/Users/amr.ali@databricks.com/c98wka4w/wkA4walk_20261219T063821Z).
Prior art (my-gcp r5, older dev 9e34d22eb): 664/666/667 PASS; first attempts hit 403 on docs/save (App SP lacked CAN_MANAGE on the run output folder). If 403 recurs: grant CAN_MANAGE to the App SP on that folder and resubmit once.

Rows pending the walk result: REQ-664, REQ-666, REQ-667 (PDF check offline on files/ plus in-browser download).
Scratch to delete at the end (D-33): App inspire-c98-wka4, folders c98wka4 and c98wka4w, walk/probe runs.

WAITING 1002853962394688 my-uae export results from the walk folder, read rows and files/ (offline PDF vector and executive-summary checks), grant App SP on output folder and resubmit once on a 403, record per-row PASS/FAIL, then D-33 cleanup
