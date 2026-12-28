# walk800d (REQ-800)
Build: origin/dev c048bab06 (release folder built locally, tag v1.6.2-rc.9 stamp, installed via workspace installer run 118095266483865, local_files=1).
App: https://inspire-c87-walk800d-7405617889454112.12.azure.databricksapps.com
INSTALL PASS installer run 118095266483865 SUCCESS; no job of the App SP running before install (App did not exist).
WIZARD-SKIPPED PASS probe run 954966992406836: /api/defaults 200, envSkipsSetupWizard=true, landing /#/home.
ASSET-HASH PASS served index-B89Kfxt_.js + index-DW2VG1eW.css, both present in the dev build's frontend/dist.
W01_start,W02_path (laptop 1280x800) PASS run 460383967894472 (first attempt), shots in /Workspace/Users/amr.ali@databricks.com/walks_c87_800d/w09laptop_20261215T212957Z
W03_data FAIL (first attempt, run 460383967894472): picker showed catalog schemas "cannot read this yet"; cause: the new App SP and the walk SP held no SELECT/USE SCHEMA on the scratch catalog. Not a product defect. Fixed by GRANT USE CATALOG, USE SCHEMA, SELECT, READ METADATA, BROWSE on the scratch catalog to both SPs (run by me, SUCCEEDED).
W09_launch (1280x800) WAITING rerun run 330337636578076 (journey --phase start --vp laptop, 4 tables), results /Workspace/Users/amr.ali@databricks.com/walks_c87_800d/w09laptop2_20261215T213535Z
R01_list R02_detail R03_value BLOCKED needs a session id from the W09 launch (JOURNEY_SESSION in walk.log); no session table exists in the scratch schema yet. Not re-checked on the dev build.
VIBE-ADDS-FEATURE BLOCKED not started: needs a generated App from a finished Discover run (Build MVP); out of the 1800 s budget.
OPEN CLEANUP (D-33, not done because the run is live): App inspire-c87-walk800d, workspace folder /Workspace/Users/amr.ali@databricks.com/inspire_install_c87walk800d, walk folder /Workspace/Users/amr.ali@databricks.com/walks_c87_800d, shared install folder /Shared/inspire-c87-walk800d, any session schema content the run creates. Grants added to the two SPs on the scratch catalog stay (harmless, scratch).
WAITING 330337636578076 when TERMINATED: export-dir w09laptop2_20261215T213535Z, read W03..W09 and JOURNEY_SESSION from walk.log, then run journey --phase review --session <id> --vp laptop, then cleanup
