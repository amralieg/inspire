# c104w21r1 result (continues c104w21) (REQ-1199, REQ-1200, REQ-1201, REQ-1205, REQ-1208)

Build: dry-run release v1.6.2-rc.8 of origin/dev 640e9be91 (nothing published; leak scan 0 hits). Profile my-aws, catalog amr_ali_cat, scratch App inspire-c98-c104w21, workspace folder c98c104w21.
Install: installer run 371862328589615 on my-aws, submitted 19:56Z, RUNNING at last check.
Created so far (D-33 cleanup due before DONE): scratch App inspire-c98-c104w21 (once installed), workspace folder c98c104w21.
Notes: rc tag needs a single-digit rc number (rc.21 refused); build_via_proxy output is a tar and must be extracted into the assets folder before rc_release.py.


Install: installer run 371862328589615 TERMINATED SUCCESS on my-aws; App https://inspire-c98-c104w21-7474654331476930.aws.databricksapps.com RUNNING, build v1.6.2-rc.8 of origin/dev 640e9be91.
Fixture: schema amr_ali_cat_02.c98_c104w21r1_fx (orders, customers) with USE SCHEMA/SELECT to account users and USE SCHEMA/SELECT/READ METADATA to the App service principal (catalog-level USE CATALOG already held).
SETUP-SKIP PASS setup wizard skipped on the installed build: /api/defaults envSkipsSetupWizard=true and no Setup Wizard text at 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, run 426990901717422 (shots SETUP-SKIP_desktop.png, SETUP-SKIP_laptop.png), build v1.6.2-rc.8
