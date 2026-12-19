# wb52 result (REQ-657 REQ-658 REQ-659 REQ-660 REQ-661 REQ-662)
BUILD PASS dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94 (leak scan 0 hits, 4 release files), settings outside git, profile my-aws, catalog amr_ali_cat_02.
INSTALL PASS installer run 761767677468963 TERMINATED SUCCESS; scratch App inspire-c98-wb52 RUNNING, compute ACTIVE; its service principal is new, so no job of it was running.
FIXTURE granted the App service principal USE CATALOG on amr_ali_cat_02 and USE SCHEMA, SELECT, READ METADATA on schema c98_wb37_fx (tables customers, orders).
WALKER app/scripts/live_walk/walk658_662.mjs copied from branch scratch/c98_c104w62r5 (rows 658-662; REQ-657 walker still to write after a finished App-launched run exists). Earlier walks of 658/660/661/662 failed only because no finished run was in the App launch ledger (SEC-02, 403 on /api/run/id); this walk launches one through the App first.
WALK journey.mjs --phase start submitted on my-aws run 184628828106605, results folder /Workspace/Users/amr.ali@databricks.com/c98wb52/walks/wb52start_20261219T083740Z
CREATED (D-33 to delete): App inspire-c98-wb52 (my-aws), workspace folder c98wb52, the grants above (schema c98_wb37_fx is pre-existing, not mine), journey run output folders.
NOT BEING WORKED ON: REQ-657 walker; no walk of any row has run yet.
WB52R1 START WALK journey --phase start run 184628828106605 TERMINATED SUCCESS on my-aws, results folder exported: J01-W09 and M01 desktop PASS (0 console errors), launched session 179766963800148227, discovery job run 527075032571740 (job 153499484590614), served assets index-6Gvroceo.js. App https://inspire-c98-wb52-7474654331476930.aws.databricksapps.com
NOT BEING WORKED ON: REQ-657 walker; walk of REQ-657..662 rows has not run; D-33 delete pending (App inspire-c98-wb52, folder c98wb52).
WAITING 527075032571740 my-aws when TERMINATED: submit_walk.py --profile my-aws --app <App URL> --base /Workspace/Users/amr.ali@databricks.com/c98wb52/walks walk658_662.mjs wb52r1 -- --session 179766963800148227 (both viewports), write walk657, then D-33 delete App inspire-c98-wb52 and folder c98wb52
WB52R2 WALK walk658_662.mjs --session 179766963800148227 (both viewports) submitted on my-aws run 672957701006791, results folder /Workspace/Users/amr.ali@databricks.com/c98wb52/walks/wb52r2_20261219T085236Z; discovery run 527075032571740 was TERMINATED SUCCESS. App inspire-c98-wb52 RUNNING.
NOT BEING WORKED ON: REQ-657 walker not yet written; no row has a PASS/FAIL yet; D-33 delete pending (App inspire-c98-wb52, folder c98wb52).
WAITING 672957701006791 my-aws when TERMINATED: export the results folder, write one PASS/FAIL line per REQ-658..662 from results.json, then write and run walk657, then D-33 delete App inspire-c98-wb52 and folder c98wb52
