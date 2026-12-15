# walkmvp4 result (builder c80)
Build under walk: dev 216e52f09 as v1.6.2-rc.1 (App header shows it; served assets index-CJWa6a3o.js, index-DW2VG1eW.css). App inspire-c79-walkmvp4 on my-adp: https://inspire-c79-walkmvp4-7405617889454112.12.azure.databricksapps.com (installed by the workspace installer, run 908204536967135, by the previous builder). Neutral source: vibe_dryrun_smoke_v2.c79_src (sales_customers, sales_franchises, sales_transactions).
Why the earlier Discover walk (run 824444216318620) failed: the walk identity (inspire_test_nonadmin) held no grant on the 3 tables ("You can read 0 of 3 tables", /api/run/check 403). Fixed: GRANT USE SCHEMA, SELECT, READ METADATA on the schema to the walk SP and the App SP; SHOW GRANTS lists them.
Discover walk (journey.mjs --phase start) run 843075516232227 on my-adp: J01-J02, W01-W08, M01 PASS; Discover launched: session 1797298071548274928, Discover job run 548547580283376 (RUNNING at 01:31Z). Results folder /Workspace/Users/amr.ali@databricks.com/walks/mvp4start2_20261215T012601Z.
ISSUE (proposed Medium, evidence): W09_launch right after launch: GET /api/inspire/run-figures 500 and GET /api/inspire/value/answers 500 (walk run 843075516232227, desktop). Cause not yet shown.
No MVP exists on the App yet; the vibe edits need a built MVP (build 1) and then a second build with vibes (build 2).
REQ-045 BLOCKED not walked yet: needs a built MVP (build 1 not started; Discover run 548547580283376 still running)
REQ-047 BLOCKED not walked yet: same
REQ-046 BLOCKED not walked yet: same
WAITING 548547580283376 when the Discover job ends: Review (session 1797298071548274928) > Build MVP on one use case (wizard Recommended, App with Genie, Create a new App, Build), wait for its job and record its run id, then vibe rebuilds: "add a column", "remove the <page> page", and an unmet ask, each walked at 1440x900 and 1280x800.
