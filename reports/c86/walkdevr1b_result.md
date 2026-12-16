# walkdevr1b (REQ-574, REQ-620), my-gcp
Finding: install run 796273237351785 (dev 22b3898d0) FAILED, not SUCCESS: "App compute did not reach ACTIVE after 5 minutes (still STARTING)" at inspire_setup.py step_create_app_and_find_sp:1456 (platform start delay; the compute is ACTIVE now). App inspire-c91-walkdevr1 exists, not deployed.
Action: rebuilt release v1.6.2-rc.9 stamp from current origin/dev 311138b66 (zip + manifest re-imported into folder inspire-install-c91-walkdevr1, assets tar reused: assets unchanged), resubmitted installer run 451203918271956 (my-gcp).
Created (D-33, delete at the end): App inspire-c91-walkdevr1; workspace folder inspire-install-c91-walkdevr1; schema amrali_cat.c91_walkdevr1_fx; walks/w91d_* folders to come; the App's Discover job; serverless job 219551744106483 (assets copy).
Install: run 451203918271956 FAILED (inspire-app.zip != manifest: workspace import unpacks .zip uploads and kept the old file; fixed by uploading stage_app.bin and copying it to inspire-app.zip with a serverless notebook). Run 241710605111878 SUCCESS: App inspire-c91-walkdevr1 RUNNING on origin/dev 311138b66 (stamp v1.6.2-rc.9), deployment SUCCEEDED.
Created extra (D-33): folder walks/w91d_*, notebooks cp2, stage_app.bin in the install folder.
REQ-574 BLOCKED not walked yet: Discover start walk running, run 692386574837856 (results /Workspace/Users/amr.ali@databricks.com/walks/w91d_start_20261216T043659Z)
REQ-620 BLOCKED not walked yet: same dependency
NEXT: read results.json for the session id, journey.mjs --phase review --session <id> --wait, journey_docs.mjs --session <id> at 1440x900 and 1280x800, then D-33 cleanup.
WAITING 692386574837856 Discover start walk, then review, journey_docs both viewports, cleanup
