# q436 result (REQ-436)

REQ-436 FIXED-ON-DEV 92c9a45ed already on origin/dev: the Calculate value wizard (a0a04d842, tests e7cae08fc, 3220628df) and case-plan/per-group preview (8fcb2e210, 91a855cb9) landed 2026-11-21. No new code needed (step 1). Ledger row still says OPEN because it was never live-walked.
Live proof build: scratch release v1.6.2-rc.6 (dry-run build from 92c9a45ed), installer run 410907373575845 on my-adp, scratch App inspire-c98-q436, catalog sap_s4hana. Walk at 1440x900 and 1280x800 not started.
Next: when the installer run ends SUCCESS, walk the value wizard and the card value box (same size as the score box), then delete App inspire-c98-q436 and its schema/folder (D-33).
REQ-436 WALKING scratch/c98_q436r1: App inspire-c98-q436 (v1.6.2-rc.6 from 92c9a45ed, installer run 410907373575845 SUCCESS) is RUNNING on my-adp; the App holds no discovery run of its own, so the card value box is walked in the built-in demo (kinds-retail); walk run 767987507140504.
