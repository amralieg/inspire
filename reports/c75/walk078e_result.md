# walk078e (REQ-078, REQ-1194): rows R08 and R09 rewalk
Base 5211dcdb3 (walk fix 6c6314a59). Walk identity: non-admin service principal inspire_test_nonadmin on my-gcp. Retry task 315487592730362 of walk078d: TERMINATED (FAILED), so it no longer runs against the App.
Grants: before any change the identity already shows effective USE_CATALOG, USE_SCHEMA, SELECT on the source catalog, on the MVP schema and on the MVP results and feedback tables (get-effective). No grant added yet; the modal lists 2 items without names, so the rewalk shows whether any are still missing. If it does, the exact items are granted and the walk is rerun.
Rewalk submitted once with the walk078d command: run 1064493117964939 (my-gcp, serverless), build c7841cd1b, App https://inspire-c80-walk078-8259555029405006.gcp.databricksapps.com, results /Workspace/Users/amr.ali@databricks.com/walks/walk078e_20261215T114808Z.
Cleanup (D-33) pending: App inspire-c80-walk078, folder c80_walk078_install, any grants added (none so far).
WAITING 1064493117964939 read results.json and shots in the results folder, record R08 R09, grant any still-missing reads if the modal shows, then cleanup
