# g769 result (REQ-769)
REQ-769 step 1: origin/dev already satisfies the row. The bulk value progress bar and growing total box landed in 17c99c875 and 3871f7d04; test/valueBulk.test.mjs passes 16/16 locally on 032ed6416. The edit wizard (Keep this number / Let me add manually / Recalculate) is in ValueEditPanel.jsx on dev.
Live proof: dry-run release v1.6.2-rc.9 built from 032ed6416 (leak scan 0 hits); installer run 580729605632381 on my-gcp for scratch App inspire-c98-g769 (catalog c98_wk8_inst, folder c98g769).
Created and to delete before DONE (D-33): App inspire-c98-g769, workspace folder /Users/<me>/c98g769, installer job run artefacts.
g769r1: installer run 580729605632381 SUCCESS on my-gcp; App inspire-c98-g769 RUNNING (https://inspire-c98-g769-8259555029405006.gcp.databricksapps.com), 1 instance, deployment 01f1fbac01611378bedb758083c7f78d.
Journey start walk (launches discovery, tables c98_wk8_data.fixture.*) submitted: run 566910247054893 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/walks/g769r1_20261219T130501Z.
D-33 created, to delete before DONE: App inspire-c98-g769, workspace folder c98g769, walk results folder above, installer and discovery job runs.
WAITING 566910247054893 my-gcp when the walk ends, read results.json for the discovery session id; when discovery reaches use cases, walk "all values at once" (Calculate value on the use cases page) at 1440x900 and 1280x800 via journey.mjs --phase review --session <id>, then D-33 cleanup
