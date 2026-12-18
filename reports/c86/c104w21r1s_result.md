# c104w21r1s result (continues c104w21) (REQ-1199, REQ-1200, REQ-1201, REQ-1205, REQ-1208)

Build: dry-run release v1.6.2-rc.8 of origin/dev 640e9be91 (nothing published; leak scan 0 hits). Profile my-aws, catalog amr_ali_cat, scratch App inspire-c98-c104w21, workspace folder c98c104w21.
Install: installer run 371862328589615 on my-aws, submitted 19:56Z, RUNNING at last check.
Created so far (D-33 cleanup due before DONE): scratch App inspire-c98-c104w21 (once installed), workspace folder c98c104w21.
Notes: rc tag needs a single-digit rc number (rc.21 refused); build_via_proxy output is a tar and must be extracted into the assets folder before rc_release.py.


Install: installer run 371862328589615 TERMINATED SUCCESS on my-aws; App https://inspire-c98-c104w21-7474654331476930.aws.databricksapps.com RUNNING, build v1.6.2-rc.8 of origin/dev 640e9be91.
Fixture: schema amr_ali_cat_02.c98_c104w21r1_fx (orders, customers) with USE SCHEMA/SELECT to account users and USE SCHEMA/SELECT/READ METADATA to the App service principal (catalog-level USE CATALOG already held).
SETUP-SKIP PASS setup wizard skipped on the installed build: /api/defaults envSkipsSetupWizard=true and no Setup Wizard text at 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, run 426990901717422 (shots SETUP-SKIP_desktop.png, SETUP-SKIP_laptop.png), build v1.6.2-rc.8
REQ-1200 PASS wizard Data step reaches table pick and Review with the App service principal holding USE SCHEMA/SELECT/READ METADATA on the fixture (no ABAC read gate): journey W01-W08 PASS at 1440x900 (run 490444346310048) and 1280x800 (run 907686941980854), 0 console errors, 0 4xx/5xx, served assets index-BWby2VSo.js / index-BHxzpTyg.css, App https://inspire-c98-c104w21-7474654331476930.aws.databricksapps.com, build v1.6.2-rc.8 of 640e9be91, shots W03_data_desktop_light.png, W03_data_laptop_light.png
REQ-1201 PASS same walk: Data step "Let me choose" picks 4 tables with READ METADATA granted (W03_data) and Review loads (W08_review) at both viewports, runs 490444346310048 and 907686941980854, build v1.6.2-rc.8
Pending rows: REQ-1208 (click-through walk616 desktop/laptop, runs below); REQ-1199 (dashboard 401 on /workspaces,/telemetry, needs walk634 against a generated App with dashboard) and REQ-1205 (Build MVP to Genie to vibe harness) need a generated MVP: next session decides PASS or BLOCKED with evidence, never a text grep.
D-33 cleanup still due: App inspire-c98-c104w21, workspace folder c98c104w21, fixture schema amr_ali_cat_02.c98_c104w21r1_fx, walk folders under the workspace c98c104w21r1 folder, installer/walk jobs of these runs (use owned_cleanup.py with recorded names).
WAITING 792045515209389,811440915385141 my-aws when both runs end: export /Workspace/Users/amr.ali@databricks.com/c98c104w21r1/w616d_20261218T201653Z and w616l_20261218T201718Z with databricks workspace export-dir, write the REQ-1208 row from results.json, then decide REQ-1199 and REQ-1205, run D-33 cleanup, write DONE <sha>
