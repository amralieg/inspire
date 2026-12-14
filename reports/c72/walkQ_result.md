# c72 walkQ result (serverless my-gcp, partial: rerun in progress)
Build: dev d337aecc6 installed on scratch App inspire-fw7-gcp through the root inspire_installer.py (installer run 116254445267195 SUCCESS; no job of the App's service principal was running before). App URL https://inspire-fw7-gcp-8259555029405006.gcp.databricksapps.com.
Install proof (probe run 286447722980453): /api/defaults 200 with envSkipsSetupWizard true, agentVersion v1.6.2-rc.7; served asset index-C2eAZrSE.js = local build index-C2eAZrSE.js.
Not worked on: any product change, other Apps.
C72-FW7-W03 FIXED (first run FAIL) (first launch walk, run 960174543729173, 1440x900 light): rows J01 to W02 PASS; first red check W03_data (wizard Data step, "Let me choose", 4 tables ticked). Evidence: POST /api/run/check returned 403 {"unreadable":[the 4 ticked tables],"error":"You can't read 4 source tables; ask the owner for SELECT"} (message from app/backend/lib/ucReads.js runUnreadableTablesText, the person-side read check). Root cause: HARNESS SETUP, not product. The person in the walk is the walk service principal; it held only USE CATALOG on the data catalog and nothing on the test schema (grants get on the schema returned empty), so the product correctly refused. W04 to W09 then failed only because Next stayed disabled (locator.click timeout 20 s), a knock-on of W03.
Fix: GRANT USE SCHEMA, SELECT on the synthetic test schema to the walk service principal (harness data, no code change).
C72-FW7-W03 rerun (run 74201683215599, 1440x900 light, build index-C2eAZrSE.js): J01 to W09 and M01 all PASS, 0 console errors, 0 4xx/5xx; Discover launched, session 1797241581198605769, run 233869935396472 (RUNNING at this report).
REQ-608 BLOCKED waiting for the Discover run 233869935396472 to finish (needs a finished session with use cases); not walked
C71-MONITOR-NOUC BLOCKED same reason
C70-DOCS-WSLIST-404 BLOCKED same reason
C70-CASEPLAN-400 BLOCKED same reason
C66-DOCS-EXPORT404 BLOCKED same reason
Left: when the run ends, journey.mjs --phase review --session 1797241581198605769 and journey_docs.mjs at 1440x900 and 1280x800, one screenshot per row id. Time budget (3600s) used up by the install, upload and two launch walks.
WAITING 233869935396472
