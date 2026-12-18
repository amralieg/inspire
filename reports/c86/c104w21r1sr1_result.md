# c104w21r1sr1 result (continues c104w21r1s) (REQ-1199, REQ-1200, REQ-1201, REQ-1205, REQ-1208)

Build: dry-run release v1.6.2-rc.8 of origin/dev 640e9be91 (nothing published; leak scan 0 hits). Profile my-aws, catalog amr_ali_cat, scratch App inspire-c98-c104w21, workspace folder c98c104w21.
Install: installer run 371862328589615 on my-aws, submitted 19:56Z, RUNNING at last check.
Created so far (D-33 cleanup due before DONE): scratch App inspire-c98-c104w21 (once installed), workspace folder c98c104w21.
Notes: rc tag needs a single-digit rc number (rc.21 refused); build_via_proxy output is a tar and must be extracted into the assets folder before rc_release.py.


Install: installer run 371862328589615 TERMINATED SUCCESS on my-aws; App https://inspire-c98-c104w21-7474654331476930.aws.databricksapps.com RUNNING, build v1.6.2-rc.8 of origin/dev 640e9be91.
Fixture: schema amr_ali_cat_02.c98_c104w21r1_fx (orders, customers) with USE SCHEMA/SELECT to account users and USE SCHEMA/SELECT/READ METADATA to the App service principal (catalog-level USE CATALOG already held).
SETUP-SKIP PASS setup wizard skipped on the installed build: /api/defaults envSkipsSetupWizard=true and no Setup Wizard text at 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, run 426990901717422 (shots SETUP-SKIP_desktop.png, SETUP-SKIP_laptop.png), build v1.6.2-rc.8
REQ-1200 PASS wizard Data step reaches table pick and Review with the App service principal holding USE SCHEMA/SELECT/READ METADATA on the fixture (no ABAC read gate): journey W01-W08 PASS at 1440x900 (run 490444346310048) and 1280x800 (run 907686941980854), 0 console errors, 0 4xx/5xx, served assets index-BWby2VSo.js / index-BHxzpTyg.css, App https://inspire-c98-c104w21-7474654331476930.aws.databricksapps.com, build v1.6.2-rc.8 of 640e9be91, shots W03_data_desktop_light.png, W03_data_laptop_light.png
REQ-1201 PASS same walk: Data step "Let me choose" picks 4 tables with READ METADATA granted (W03_data) and Review loads (W08_review) at both viewports, runs 490444346310048 and 907686941980854, build v1.6.2-rc.8
REQ-1208 BLOCKED click-through walk616 on the installed build v1.6.2-rc.8 reached only #/home and #/start: desktop run 792045515209389 (154 rows, 0 FAIL, 142 PASS, 12 NO-EFFECT, 46 unclickable, 2407 s) and laptop run 811440915385141 (159 rows, 0 FAIL, 146 PASS, 17 NO-EFFECT, 21 unclickable, 2410 s) on my-aws, App inspire-c98-c104w21, served assets index-BWby2VSo.js / index-BHxzpTyg.css; no FAIL, but the row's own defect (#/run 403 on a remembered run, data-dependent openers) was never reached: the 'Open run' controls timed out as unclickable (8000 ms), so no PASS is claimed; needs a walk that opens #/run on an existing run
REQ-1199 BLOCKED dashboard 401 on /workspaces and /telemetry needs a signed-in browser on the dashboard host and a generated MVP App with a dashboard; the scratch App had no generated MVP and a Build MVP run exceeds this session's budget; ledger marks it a duplicate of REQ-1231; not proven, no text grep substituted
REQ-1205 BLOCKED Build MVP to Genie to vibe harness needs a generated MVP and Genie space; none existed on this install and a build run exceeds this session's budget; ledger marks it a duplicate of REQ-102/REQ-189; not proven
D-33 cleanup DONE on my-aws: deleted App inspire-c98-c104w21 (get returns does-not-exist), schema amr_ali_cat_02.c98_c104w21r1_fx (get returns does-not-exist), workspace folders c98c104w21 and c98c104w21r1 (no longer listed); no jobs named c104w21 remain; no refused deletes
DONE_PLACEHOLDER
