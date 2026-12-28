# hb08r1 result (continues hb08) (REQ-581, REQ-629)
Base origin/dev febd13410. Dry-run release v1.6.2-rc.9-dry installed on App inspire-c98-wk7 (my-gcp), installer run 95756488237427 SUCCESS, App RUNNING, deployment 2026-12-19T17:08:23Z. Built frontend entry asset index-DCl4bUAC.js (served hash check is done by the walk specs, --built).
Discover start walk (journey.mjs --phase start, tables c98_g549_fx customers+orders) submitted on my-gcp: run 936173286121840, results folder /Workspace/Users/amr.ali@databricks.com/walks_hb08/hb08start_20261219T171113Z.
REQ-581 not yet walked
REQ-629 not yet walked
Run 936173286121840 FAILED at W03_data: App service principal could not read the scratch schema c98_g549_fx (not a product defect). Granted USE CATALOG, BROWSE on the scratch catalog and USE SCHEMA, SELECT on the scratch schema to the App SP (statements SUCCEEDED), then resubmitted the start walk on my-gcp: run 670246170943265, results /Workspace/Users/amr.ali@databricks.com/walks_hb08/hb08r1_20261219T172417Z.
No App, job, alert, dashboard or Genie space created by this session (D-33).
WAITING 670246170943265 my-gcp read the walk results, take the session id, then run walkhb08_581.mjs (monitor and review) and walkhb08_629.mjs at both viewports with --built index-DCl4bUAC.js, compare cards/value with SQL, write the REQ rows
