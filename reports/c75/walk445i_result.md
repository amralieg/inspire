# walk445i (REQ-445 / REQ-1116, builder for Coordinator 80), branch scratch/c80_walk445i (based on scratch/c79_walk445h, which holds g + 616h merge + the grant-plan fix)
STEP 1 PASS carried from walk445h: App SP 4b51ec9d-7d88-4dfa-abcd-a13bce77fa20 holds READ_METADATA on the scratch catalog and source schemas (my-gcp, App inspire-c76-walk445).
STEP 2 PASS carried from walk445h: app/scripts/live_walk grant script grant_walk_identity.py app_grant_plan includes READ METADATA; test test_app_principal_grants_read_metadata.
R01 PASS desktop 1440x900 run 510660079563047 (carried from walk445h, commit 384f5059f): wizard past Permission Required, All Good Build it Now clicked, build job run 826194997684215.
R01 PASS laptop 1280x800 run 735240727629409 (carried from walk445h).
BUILD run 826194997684215 TERMINATED SUCCESS (checked by this builder, 2574s).
Post phase (R02-R04) submitted on my-gcp, desktop 1440x900 only (R02 uninstalls the generated App, so a second viewport run after it cannot walk R03): run 906770321928204, results in /Workspace/Users/amr.ali@databricks.com/walks/walk445i_post_desktop_20261215T013945Z
R04 will report BLOCKED: no --value-sql was given (the per-use-case value query is not known to this builder).
NOT WORKED ON: laptop post phase, R04 SQL, asset hash check, product code, my-uae, my-aws.
WAITING 906770321928204 read results.json in the folder above for R03, R04, R02 and add their lines; then laptop R03 would need a fresh build
