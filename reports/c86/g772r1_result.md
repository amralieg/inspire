# g772 result (REQ-772, value wizard redesign)

STEP 1: origin/dev already satisfies the wizard-steps part of the row. Evidence on dev: 50303ee88 (value wizard v4 wiring, REQ-772/776/782), b5cdbffbd (wizard fits every step at 1440x900 and 1280x800), test app/frontend c33Wz7WizardSteps.ui.test.mjs, and live walk c104w65r7 REQ-772 PASS at both viewports (run 917355395439714, build v1.6.2-rc.9). The formula bar placement is superseded by D-C52-28 / REQ-773 (top, not bottom). Wizard code has changed on dev since that walk (e.g. 1985350c7 REQ-603), so a fresh walk on origin/dev 032ed6416 is in progress.

REQ-772 PASS-ON-DEV (prior walk) b5cdbffbd, 50303ee88; fresh walk pending on 032ed6416
REQ-772 PASS-ON-DEV (prior walk) b5cdbffbd, 50303ee88; fresh walk on 032ed6416 in progress (g772r1: build my-gcp, install inspire-c98-g772r1)
WAITING build g772r1 my-gcp wheel build then rc_release dry-run, drive_install, walk wizard
