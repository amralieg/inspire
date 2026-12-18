# wkx4 result (my-adp; App inspire-c98-wkx4; branch scratch/c98_wkx4 from origin/dev e5168e3f0)
Build: release v1.6.2-rc.9 built from origin/dev e5168e3f0 (package-for-workspace.sh, then app/installer/release.py build with the shared v1.6.2 assets), staged through a volume to a workspace folder, installed with local_files=1.
Install run 159864287496392 submitted on my-adp. App did not exist before (apps get: does not exist), so no job of its service principal was running.
Created (D-33, delete before DONE): App inspire-c98-wkx4; schemas amrali_semunity.c98_wkx4_inst, c98_wkx4_stage (volume files), c98_wkx4_fx; workspace folders c98wkx4 and walks; any job, alert, dashboard, Genie space the walks create.
Ledger note: rows REQ-229/230/232/238/241/247/1457 carry no separate ask or live-check text; the evidence column is the only description.
INSTALL PASS: install run 159864287496392 SUCCESS; App https://inspire-c98-wkx4-7405617889454112.12.azure.databricksapps.com; smoke run 1068734518971710 L01-install PASS: served asset index-D7awpZvy.js equals the built frontend/dist index, agent v1.6.2-rc.9, /api/defaults envSkipsSetupWizard true, /api/health 200.
Fixture: amrali_semunity.c98_wkx4_fx.customers (2000 rows), orders (20000), products (25), neutral generated data; USE SCHEMA + SELECT granted to the walk SP and the App SP.
Discovery start run 314763709673464 submitted (journey --phase start).
Not worked: every REQ row so far (needs the discovery session and an MVP build).
Rows REQ-229, REQ-230, REQ-232, REQ-238, REQ-241, REQ-247, REQ-1457: NOT walked yet (BLOCKED on the discovery session: each needs a finished discovery, then Build MVP with Alert ticked, a publish, and for REQ-241 a second keep-previous publish). Not worked: Medium and below.
Cleanup still owed (D-33): see Created list above; nothing deleted yet.
WAITING 314763709673464 when TERMINATED: export /Workspace/Users/amr.ali@databricks.com/c98wkx4/walks/wkx4start_20261218T034847Z, read the session id, wait for discovery to finish, then run journey --phase review, mvp.mjs (--alert-email for REQ-1457), walk each row at desktop and laptop, delete everything created
