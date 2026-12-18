# c104w53 result (REQ-0843, REQ-0844, REQ-1232)

Build: dry-run v1.6.2-rc.9 of branch scratch/c98_c104w53 (code commit 98d95cac5, walk script on top), installed on scratch App inspire-c98-c104w53 (my-gcp), installer run 31540017916721 SUCCESS. App URL: https://inspire-c98-c104w53-8259555029405006.gcp.databricksapps.com (state RUNNING).

REQ-0843 BLOCKED-PENDING-WALK code on branch: schema expand shares one picker budget between SHOW SCHEMAS and the state probe (server.js, GET /api/catalogs/:catalog/schemas). Fail-first test: backend/test/launchStalled.test.js "expanding a schema on a cold warehouse ..." (failed before at ~3 s, passes after). Live walk walk0843.mjs submitted as run 702547632438977, results in /Workspace/Users/amr.ali@databricks.com/walks/c104w53_20261218T222951Z.
REQ-0844 BLOCKED-PENDING-WALK code on branch: a SHOW SCHEMAS or SHOW CATALOGS still running at the budget is cancelled (answeredOrCancelled, executeSql signal). Same test asserts the cancel POST. Live walk: same run; a real cold-warehouse cancel cannot be forced on demand, the walk checks no SHOW SCHEMAS stays RUNNING.
REQ-1232 NOT STARTED-IN-CODE no change made: the row gives no reproducible site. The source-table refusal text (appUnreadableMessage) is pinned by decided tests (catalogAccess, implementRoutes) that end with "details for your admin are in Permission Required", so rewording it would need an assertion edit, which is not allowed. The result-table check already names "SELECT on <table>" (inspireImplement.js:3304). Next step: reproduce on the installed App with a result table the App SP cannot read (no grants needed), find the raw 403 site, fix with a fail-first test, rebuild, re-walk.

Lines changed (src, tests): server.js +17/-7 (approx), launchStalled.test.js +20/-0, walk0843.mjs +55 (new).
Not worked on: REQ-1232 code; screenshots per REQ and wizard-skipped proof pending the walk.
D-33 cleanup still owed: App inspire-c98-c104w53, installer folder /Users/amr.ali@databricks.com/c98c104w53, walk folder above, schema/objects the installer made in catalog c98_wk8_inst; none deleted yet.

WAITING 702547632438977 my-gcp fetch walk results (databricks workspace export-dir), record PASS/FAIL for REQ-0843/0844 with shots, then investigate REQ-1232 on the installed App, then D-33 cleanup and DONE
