# wkA1 result (REQ-179 REQ-197 REQ-210 REQ-214)
Walked dev sha: 357905845 (dry-run release v1.6.2-rc.9, profile my-uae, catalog vibe_airline_v509, App inspire-c98-wka1).
Earlier walks (c104w01r12sr10, my-gcp): REQ-179 FAIL (after as-is rebuild Build page reads "1 published, with a vibe ask not met" though no vibe given), REQ-197 PASS, REQ-210 FAIL (rebuild defaults to "Keep v1 live", implementWizard.js:557, publishes side App "-v2"), REQ-214 FAIL (scoreboard lists no asks while App serves the filter). Walks run before the build ended gave false FAILs.
Install: installer job run 329587200701630 on my-uae submitted 06:36Z; App URL https://inspire-c98-wka1-3642885996758754.14.azure.databricksapps.com (compute STARTING).
Created for D-33 cleanup: App inspire-c98-wka1, installer job, schema(s) in vibe_airline_v509, workspace folder /Users/amr.ali@databricks.com/c98wka1.
REQ-179 BLOCKED pending install
REQ-197 BLOCKED pending install
REQ-210 BLOCKED pending install
REQ-214 BLOCKED pending install
WAITING 329587200701630 my-uae when the installer run ends: databricks apps get inspire-c98-wka1 shows RUNNING; prove wizard skipped (walkSetupSkipped.mjs); then journey.mjs start on fixture tables, build MVP, walkreq_mvp/rebuild/vibe
