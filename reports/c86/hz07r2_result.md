# hz07r2 (continues hz07r1; hz07r1 lines kept above the hz07r2 lines)
Build: dev 77dfb9587 (contains febd13410), dry-run v1.6.2-rc.9, installed onto existing App inspire-c98-q1157 (my-aws, installer run 5744645469136 SUCCESS, App RUNNING). The App named in the brief, inspire-c98-g257r3, does not exist on my-aws, my-gcp or my-uae and Apps may not be created, so the stale scratch App inspire-c98-q1157 was used. Built asset hash: index-DCl4bUAC.js (served hash is read by the walk, not yet compared).
App SP 5f3b23d3-4c3a-4486-9927-983d5d322f84 granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA on the scratch catalog (no other change).
Created: no App, job, alert, dashboard or Genie space beyond the walk jobs and the Discover job the walk starts (D-33 cleanup of those listed at the end).
Discovery walk (journey start, tables c98_v784r6_fx.t1,t2): run 1069757523704282 on my-aws, results /Workspace/Users/amr.ali@databricks.com/c98hz07/hz07_20261219T182947Z
REQ-593b WAITING discovery walk run 1069757523704282
REQ-593d WAITING discovery walk run 1069757523704282
REQ-594i WAITING needs a finished session from run 1069757523704282
REQ-AUD-01 WAITING needs a finished session from run 1069757523704282
REQ-AUD-03 WAITING needs a finished session and the unreadable table from run 1069757523704282
hz07r1: discovery run 1069757523704282 SUCCESS (my-aws); walk results read: session 1797705390296842392, served assets index-DCl4bUAC.js = built hash, journey rows J01..M01 all PASS desktop 1440x900 (0 console errors, 0 bad responses). 1280x800 and rows 593b/593d/594i/AUD-01/AUD-03 not yet walked.
walk594 (REQ-594i) submitted: run 468061890798710 on my-aws, results /Workspace/Users/amr.ali@databricks.com/c98hz07/hz07r1_20261219T184135Z
hz07r2: hz07r1's last line named run 468061890798710 (walk594 = REQ-594fgi) not the 1069757523704282 in the brief; both runs TERMINATED:SUCCESS on my-aws.
REQ-594i PASS build dev 77dfb9587 (v1.6.2-rc.9) App https://inspire-c98-q1157-7474654331476930.aws.databricksapps.com hash served index-DCl4bUAC.js=built index-DCl4bUAC.js viewports 1440x900,1280x800 (walk594 REQ-594fgi_desktop/laptop, run 2461492640243 my-aws, session 1797705390296842392: value dialog opened, wizard stepped, input changed, no 20M cap on the sum; 0 console errors, 0 4xx/5xx) shots reports/c86/shots/REQ-594i_1440x900.png, reports/c86/shots/REQ-594i_1280x800.png. Earlier run 468061890798710 same PASS both viewports.
REQ-593b NOT-WALKABLE superseded by REQ-593d per its ledger row; no separate surface.
REQ-593d BLOCKED discovery half (user-token metadata reads on the Data step) shown only by journey W03/W09 PASS at 1440x900; the build half (builder SP, per-use-case grant, Request Access status) needs a Build/MVP/generated-app job, barred by HARD STOP L-gen until REQ-1481..1485 are on dev; 1280x800 not walked.
REQ-AUD-01 NOT-WALKABLE umbrella row: its ledger text says every open part (APP job x n tags, value-driven 10-20 selection, latency budget, benchmark) is owned by a child row; no single surface to drive.
REQ-AUD-03 BLOCKED walkaud03 needs a discovery session that names a table the signed-in walk identity cannot read. The only usable catalog (amr_ali_cat) grants SELECT at catalog level to account users and many other scratch App service principals, so no unreadable table can be made without revoking those grants (disruptive to other builders; I did not); creating a new catalog is barred. Fixture catalog c98_v784r6_fx has readable t1,t2,t3 only.
Tooling: 1a9a4cc04 one-row walks (rowwalk.mjs) now record the served asset names per row; fail-first test app/scripts/live_walk/test/rowwalkServed.test.mjs (failed before: no export servedAssets; passes after). noCompanyNames.test.js 11 pass.
D-33: created no App, job, alert, dashboard or Genie space; only walk runs 2461492640243 and one smoke run (hz07r2smoke, submitted by mistake) on my-aws, folders under /Workspace/Users/amr.ali@databricks.com/c98hz07 left (not deleted: rm outside owned cleanup).
Not worked: 593d build half, AUD-03 unreadable-table walk, both left open.
BLOCKED REQ-593d build half needs L-gen lifted; REQ-AUD-03 needs an unreadable-table fixture (catalog without catalog-wide SELECT)
