# walkdevB (REQ-064, REQ-069, REQ-040, REQ-042) profile my-gcp
FIX-ON-DEV: REQ-064 700cec8f3 (req064TopBarWorkFilter test); REQ-069 1aa561a67 + 6de7f431f + 04a18b29b; REQ-040 ed205fd30 (WaitingForAccess.jsx); REQ-042 2043bbe1f + 881738f79 + a9e9f5274. All are ancestors of origin/dev c048bab06.
BUILD: origin/dev c048bab06 (v1.6.2), release files built locally, installed through the workspace installer (offline local_files, install run 170782699967726 SUCCESS) as scratch App inspire-c84-walkdevb (RUNNING/ACTIVE) https://inspire-c84-walkdevb-8259555029405006.gcp.databricksapps.com, catalog amrali_cat (shared _inspire schema, existing Discover session 1797346039730273531 reused, no new Discover).
MVP BUILD: walkgen_build.mjs via wizard (Dashboard on, Alert off), walk run 268233003346963 SUCCESS, MVP_STARTED, 0 console, 0 4xx/5xx; MVP job run 910162731242493 "Decompose Revenue Variance - v1" RUNNING (reads samples.tpch.lineitem). Generated App name unknown until it ends: diff `databricks apps list` against it/apps_before.txt (inspire-live-walk-*).
R-064 BLOCKED needs the generated App (run 910162731242493 not finished)
R-069 BLOCKED needs the generated App
R-040 BLOCKED needs the generated App, then revoke its SP grant on the data
R-042 BLOCKED needs a wizard refusal on inspire-c84-walkdevb (revoke app SP SELECT on a source), grant, Check again
NEXT: when 910162731242493 is TERMINATED: find the new App, submit walks at desktop and laptop (REQ-064 same-label filter in top bar vs Work column; REQ-069 Work tabs, Fix this, Settings Views; REQ-040 waiting page after revoke; REQ-042 refusal, grant, Check again, no Build beside refusal), then delete the generated App, its dashboard and Genie space, App inspire-c84-walkdevb, folder /Users/amr.ali@databricks.com/c84_walkdevB_install and walk folders c84wdb_*.
CREATED (D-33, delete before DONE): App inspire-c84-walkdevb; generated App + Dashboard + Genie space from run 910162731242493; workspace folders c84_walkdevB_install, walks/c84wdb_build_*; output table in amrali_cat._inspire.
Script added: app/scripts/live_walk/walkgen_build.mjs (from scratch/c80_walk634o, Dashboard only).
WAITING 910162731242493 find the new inspire-live-walk-* App, then run the four row walks
