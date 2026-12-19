# wb65 result (dev 484920d7a)
REQ-1146 NOT-WALKABLE 484920d7a none none walk-script probe fix (boundSql in app/scripts/live_walk/walk634.mjs:13, e9ef235e3); MVP build generates no dashboard; proof: test "REQ-1146 T-DASH-01" fails on e9ef235e3^ and passes on dev (builder h1146, not re-run here)
REQ-1168 NOT-WALKABLE 484920d7a none none test-only fix (d8241c422); c32Stab2 6/6, hostedRun 29/29, req593a tests pass on dev locally (builder q1168, not re-run here); serverless node CI is on hold (REQ-1471)
REQ-1175 NOT-WALKABLE 484920d7a none none Governor 06 operations directive (ledger line 1487), no product behaviour or code site; recommend closing as an operations directive (builder h1175)
REQ-118 NOT-WALKABLE 484920d7a none none agent-side fix 6bccea573; rc14_key_measure_test.py 3/3 (builder h118); no UI path yields a 0-row key-measure proposal
REQ-1179 PENDING 484920d7a none none walkable (Documents infographic row, 1440x900 and 1280x800); needs installed build plus a completed use case with an infographic
Install: scratch App inspire-c98-wb65, release v1.6.2-rc.9 dry-run of dev 484920d7a, catalog amr_ali_cat
Install check: App inspire-c98-wb65 RUNNING on my-aws, installer run 259490034622650 SUCCESS; no job of the App SP running (active-run sweep). Fixture schema amr_ali_cat_02.c98_wb65r2_fx (4 tables copied), App SP already had catalog read grants, account users given USE SCHEMA+SELECT on that schema. A broader grant (account users on the catalog plus App SP) was refused by the auto-mode classifier "Undermining Oversight" and not retried.
Walk results folder: /Workspace/Users/amr.ali@databricks.com/walks/wb65r2_20261219T121217Z
Discovery walk 293999295709974 SUCCESS on my-aws: 12 rows PASS (J01..M01, 0 console/page/4xx-5xx errors at desktop/light); served assets index-CxDsy3Oh.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css (dev 484920d7a); session 1797682525154201409, discovery run 23487972530339 launched 12:16Z, RUNNING at 12:23Z (no completed use case yet)
WAITING 0 my-aws journey_docs.mjs submit in progress (REQ-1179)
