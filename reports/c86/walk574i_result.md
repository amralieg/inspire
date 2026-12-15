# walk574i (REQ-574 use-case infographic look), continues walk574h
Build under test: App description go/inspire v1.6.2, /api/defaults agentVersion v1.6.2-rc.9, dev c048bab06 (per walk574h). Profile my-gcp.
D1 PASS installer run 379879930650312 TERMINATED SUCCESS (guard notebook, offline, 475 s). App inspire-c86-walk574h state RUNNING, active deployment SUCCEEDED, URL https://inspire-c86-walk574h-8259555029405006.gcp.databricksapps.com. GET /api/defaults reports envSkipsSetupWizard=true, autoSetup=true, isDatabricksApp=true: setup wizard skipped.
D2 PASS Discover launched on the smallest fixture (samples.tpch.region, samples.tpch.nation) by serverless walk run 360726020721359 (journey.mjs --phase start, desktop 1440x900 light): rows J01 J02 W01..W09 M01 all PASS, no console errors, no 4xx/5xx. Session 1797366564886791343, Discover job run 990146728141475.
R01..R0n (REQ-574 infographic rows, both viewports) NOT walked: Discover run 990146728141475 still RUNNING after about 5 min (REQ-1088).
Created (D-33, delete at the end): App inspire-c86-walk574h; workspace folder /Workspace/Users/amr.ali@databricks.com/inspire-install-c86-walk574h (holds walks/j574_*); Discover job run 990146728141475 (a run, not an asset).
NOT being worked on: any REQ row other than 574, product code.
WAITING 990146728141475 when it terminates: run journey.mjs --phase review --session 1797366564886791343, then journey_docs.mjs --session 1797366564886791343 (generate infographic and documents), walk REQ-574 rows at 1440x900 and 1280x800, then D-33 cleanup
