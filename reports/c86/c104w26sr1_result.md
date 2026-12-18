# c104w26s result (REQ-1392, REQ-1395, REQ-1397, REQ-1399, REQ-1400)
Build: dry-run v1.6.2-rc.9 of origin/dev d136a950c, profile my-gcp, catalog c98_wk8_inst, App inspire-c98-c104w26s, workspace folder c98c104w26s, settings ~/rcset_c104w26s.json on Arclet inspire-w13, work folder /home/amr.ali/c98w/c104w26s.
Continuation: origin/scratch/c98_c104w26 does not exist; the previous session's work was not pushed, so this is a fresh build from origin/dev.
Installer run 970685372460589 submitted 20:56Z (assets uploaded, sha256 checked).
Next: when it ends, confirm the installer SUCCESS, the App is RUNNING and the setup wizard is skipped; then walk REQ-1392/1395/1397/1399/1400 at 1440x900 and 1280x800; then D-33 cleanup (App, schema, workspace folder, any job).
Continuation c104w26sr1 (21:10Z): installer 970685372460589 TERMINATED SUCCESS; App inspire-c98-c104w26s RUNNING (deployment 01f1fb26597c1d478fe3a06c6e1c62f6 SUCCEEDED), URL https://inspire-c98-c104w26s-8259555029405006.gcp.databricksapps.com, SP b99ac5f4-2760-4ce6-801e-b738a0708b8a.
Fixture: c98_wk8_data.fixture (customers, order_items, orders, payments, products); granted App SP and walk sign-in USE/SELECT on that schema only. Walk base /Workspace/Users/amr.ali@databricks.com/walks_c104w26sr1.
Submitted 21:08Z (my-gcp): setup-wizard-skipped + asset hash walk run 684483853024268 (results folder setupskip_20261218T210743Z); REQ-1399 walk1234.mjs run 642669216161906 (folder req1399_20261218T210830Z).
Still to submit after those: REQ-1395 (walkstartsync6 --once), REQ-1397 (no UI: CI settle check on installed build), REQ-1392 and REQ-1400 (walkaud03 needs a discovery session with an unreadable table); then D-33 cleanup (App inspire-c98-c104w26s, workspace folders c98c104w26s and walks_c104w26sr1, schemas in c98_wk8_inst, grants on c98_wk8_data.fixture).
WAITING 684483853024268,642669216161906 my-gcp export both result folders, record setup-skip and REQ-1399 rows, submit REQ-1395/1397/1392/1400 walks, then D-33 cleanup
