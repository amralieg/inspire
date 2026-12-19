REQ-795 ALREADY-ON-DEV 5f349ffee (fix chain: e5102bbb5, 8cc5b202c, 2b9616367, 9e9d0b5be, 5f349ffee) app/backend/test/accessRequest.test.js 20/20 pass, app/backend/test/req522_app_access.test.js 13/13 pass (14th is a skipped/todo placeholder); Request access sends through the Request for Access API with the App token, no redirect to Databricks; live walk PASS on dev per f78510580 (c104w61). permissionDialog.test.mjs is a live playwright walk, not run locally.
No code change needed; no new test needed (REQ-795 asserted in both files above).
DONE eecd43676
