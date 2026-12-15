# walk445j (REQ-445, builder for Coordinator 80), branch scratch/c80_walk445j (continues walk445i; PASS lines carried unchanged)
STEP 1 PASS carried from walk445h: App SP 4b51ec9d-7d88-4dfa-abcd-a13bce77fa20 holds READ_METADATA on the scratch catalog and source schemas (my-gcp, App inspire-c76-walk445).
STEP 2 PASS carried from walk445h: app/scripts/live_walk grant script grant_walk_identity.py app_grant_plan includes READ METADATA; test test_app_principal_grants_read_metadata.
R01 PASS desktop 1440x900 run 510660079563047 (carried from walk445h, commit 384f5059f): wizard past Permission Required, All Good Build it Now clicked, build job run 826194997684215.
R01 PASS laptop 1280x800 run 735240727629409 (carried from walk445h).
BUILD run 826194997684215 TERMINATED SUCCESS (checked by this builder, 2574s).
Post phase (R02-R04) submitted on my-gcp, desktop 1440x900 only (R02 uninstalls the generated App, so a second viewport run after it cannot walk R03): run 906770321928204, results in /Workspace/Users/amr.ali@databricks.com/walks/walk445i_post_desktop_20261215T013945Z
R04 will report BLOCKED: no --value-sql was given (the per-use-case value query is not known to this builder).
NOT WORKED ON: laptop post phase, R04 SQL, asset hash check, product code, my-uae, my-aws.
Walk fix (this builder): the post phase never selected the built use case on the Build page (the first use case, still building, was selected, so Open App was missing and Uninstall disabled: cause of run 906770321928204 FAIL); walk445_mvp.mjs now selects --uc, and --keep skips R02 so the laptop phase can run before the uninstall; test in backend/test/walk445Parts.test.js.
R01 PASS laptop 1280x800 post phase (Build page offers Open App for Forecast New Account Opening Volume) run 782916005288087 (my-gcp), shots/R01_laptop.png in /Workspace/Users/amr.ali@databricks.com/walks/walk445j_post_laptop_20261215T093653Z, no console errors or 4xx/5xx.
R03 FAIL laptop 1280x800 run 782916005288087: App https://inspire-live-walk-account-8259555029405006.gcp.databricksapps.com shows "This App could not start / The App answered HTTP 500" (C80-MVPAPP-500, High, fixed by another builder; product code not touched), no Genie control; shots/R03_laptop.png in /Workspace/Users/amr.ali@databricks.com/walks/walk445j_post_laptop_20261215T093653Z.
R04 BLOCKED value in App vs SQL: no per-use-case value SQL exists in REQ-445 (ledger row has none) nor in walk445g/h/i results; needs --value-sql from Amr or the coordinator, and R03's App must start first.
Desktop post phase (R01, R03, R04, R02 uninstall) submitted: run 768079654842382 (my-gcp), results in /Workspace/Users/amr.ali@databricks.com/walks/walk445j_post_desktop_20261215T094224Z
NOT WORKED ON: asset hash check, product code, R04 SQL, my-uae, my-aws.
WAITING 768079654842382 read results.json in the desktop folder for R01 R03 R04 R02 desktop lines (R03 expected FAIL C80-MVPAPP-500; R02 uninstall takes up to 5 min)
