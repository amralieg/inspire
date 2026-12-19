# wkA1 result (REQ-179 REQ-197 REQ-210 REQ-214)
Walked dev sha: 357905845 (dry-run release v1.6.2-rc.9, profile my-uae, catalog vibe_airline_v509, App inspire-c98-wka1).
Earlier walks (c104w01r12sr10, my-gcp): REQ-179 FAIL (after as-is rebuild Build page reads "1 published, with a vibe ask not met" though no vibe given), REQ-197 PASS, REQ-210 FAIL (rebuild defaults to "Keep v1 live", implementWizard.js:557, publishes side App "-v2"), REQ-214 FAIL (scoreboard lists no asks while App serves the filter). Walks run before the build ended gave false FAILs.
Install: installer job run 329587200701630 on my-uae submitted 06:36Z; App URL https://inspire-c98-wka1-3642885996758754.14.azure.databricksapps.com (compute STARTING).
Created for D-33 cleanup: App inspire-c98-wka1, installer job, schema(s) in vibe_airline_v509, workspace folder /Users/amr.ali@databricks.com/c98wka1.
Install: run 329587200701630 TERMINATED SUCCESS 06:42Z; App inspire-c98-wka1 RUNNING (databricks apps get).
SETUP-SKIP PASS desktop 1440x900 and laptop 1280x800: walk run 1117907210854831 (my-uae), probe skip=true, wizardText=false, asset index-DI01s6Qu.js, 0 console errors, 0 4xx/5xx, shots SETUP-SKIP_{desktop,laptop}.png.
Fixture: schema vibe_airline_v497.wka1_fx (franchises, customers, products, orders) created; App SP granted USE CATALOG, BROWSE, USE SCHEMA, SELECT.
DENIED by the auto-mode classifier (not retried): GRANT USE CATALOG / USE SCHEMA, SELECT on vibe_airline_v497.wka1_fx TO `account users` (intended for the walk identity, whose name I do not have). Without that grant journey.mjs --phase start fails W03 (table not pickable).
Created for D-33: App inspire-c98-wka1, installer job run, schema vibe_airline_v497.wka1_fx, folders /Users/amr.ali@databricks.com/c98wka1 and c98wka1walks.
REQ-179 BLOCKED needs built MVP (discovery not run: walk identity grant denied)
REQ-197 BLOCKED needs built MVP and rebuild
REQ-210 BLOCKED needs built MVP and rebuild
REQ-214 BLOCKED needs built MVP and vibe rebuild
BLOCKED grant of USE SCHEMA and SELECT on vibe_airline_v497.wka1_fx to the walk identity was denied by the auto-mode classifier; need the walk SP name or approval to grant to `account users`
