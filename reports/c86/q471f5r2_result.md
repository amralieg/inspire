# q471f5r2 result (REQ-471, continues q471f5)

Step 1: REQ-471 is a verification ask ("test on my aws where ugw is enforced, test on other profiles too"), not a code defect. origin/dev fb6fad74e already carries the fixes (cc12ddd8a, 119f6175d, 434dc2b8e) and the walk script app/scripts/live_walk/walk471.mjs. Earlier walks: q471nr1 PASS on my-aws (v1.6.2-rc.9-dry 86ad7a2fa, 15 catalogs, both viewports), q471sr2 PASS on my-adp (v1.6.2-rc.8, 74 catalogs, both viewports). No new code change needed; remaining proof is my-gcp.
Step 3: build v1.6.2-rc.9-dry from origin/dev fb6fad74e (leak scan 0 hits), installer run 587744223379121 submitted on my-gcp for scratch App inspire-c98-q471f5 (catalog amrali_wwi).
Created for D-33 cleanup: App inspire-c98-q471f5, workspace folder /Users/amr.ali@databricks.com/c98q471f5, schema objects the installer makes in catalog amrali_wwi (schema drop is destructive, will be skipped and listed).
Install run 587744223379121 on my-gcp: TERMINATED:SUCCESS. App inspire-c98-q471f5 RUNNING, App SP had no job running at walk submit.
Walk submitted: walk471.mjs run 1116218057004696 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/c98q471f5/q471f5r1_20261219T024810Z
REQ-471_desktop PASS 1440x900, build v1.6.2-rc.9-dry from dev fb6fad74e, App https://inspire-c98-q471f5-8259555029405006.gcp.databricksapps.com on my-gcp, walk471.mjs run 1116218057004696, Data step catalog list loaded (83 catalogs), console 0, page errors 0, no 4xx/5xx, screenshot reports/c86/q471f5r2_shots/REQ-471_desktop.png
REQ-471_laptop PASS 1280x800, same build/App/run, 83 catalogs, console 0, page errors 0, no 4xx/5xx, screenshot reports/c86/q471f5r2_shots/REQ-471_laptop.png
D-33 cleanup: App inspire-c98-q471f5 deleted and workspace folder /Workspace/Users/amr.ali@databricks.com/c98q471f5 deleted (both verified gone on my-gcp). Skipped (destructive): schema objects the installer created in catalog amrali_wwi.
DONE c84aa9fe6
