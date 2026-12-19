# g772 result (REQ-772, value wizard redesign)

STEP 1: origin/dev already satisfies the wizard-steps part of the row. Evidence on dev: 50303ee88 (value wizard v4 wiring, REQ-772/776/782), b5cdbffbd (wizard fits every step at 1440x900 and 1280x800), test app/frontend c33Wz7WizardSteps.ui.test.mjs, and live walk c104w65r7 REQ-772 PASS at both viewports (run 917355395439714, build v1.6.2-rc.9). The formula bar placement is superseded by D-C52-28 / REQ-773 (top, not bottom). Wizard code has changed on dev since that walk (e.g. 1985350c7 REQ-603), so a fresh walk on origin/dev 032ed6416 is in progress.

REQ-772 PASS-ON-DEV (prior walk) b5cdbffbd, 50303ee88; fresh walk pending on 032ed6416
REQ-772 PASS-ON-DEV (prior walk) b5cdbffbd, 50303ee88; fresh walk on 032ed6416 in progress (g772r1: build my-gcp, install inspire-c98-g772r1)
g772r2: g772r1's last line had no run id (UNKNOWN). Its build was in fact complete and its installer run is live: v1.6.2-rc.9 dry-run build from origin/dev 032ed6416, scratch App inspire-c98-g772r1 on my-gcp, release folder /Users/amr.ali@databricks.com/c98g772r1/v1.6.2-rc.9, installer run 670367260208036 (RUNNING at 13:05Z, drive_install.py still polling it from ~/c98w/g772r1/it). Adopted, not rebuilt (no second install, no extra resources).
REQ-772 PASS-ON-DEV (prior walk) b5cdbffbd, 50303ee88; fresh walk of the 9 wizard steps at 1440x900 and 1280x800 pending the install
g772r3: run 670367260208036 (my-gcp installer) FAILED, infrastructure: 'Failed to create app inspire-c98-g772r1. Workspace 8259555029405006 has reached the maximum limit of 100 apps.' (my-gcp and my-uae hold 100 apps, my-aws 99). Not a product failure. Rebuilding v1.6.2-rc.9 dry-run from 7a64a1a11 (= dev 032ed6416 wizard code) for one install on my-aws as scratch App inspire-c98-g772r3, schema amr_ali_cat.c98_g772r3_inst. No app of anyone else deleted.
WAITING none my-aws release build in progress at 13:12Z; next: install via drive_install.py
