# walk004 live walks (build c7841cd1b, scratch App on my-gcp, installed through the workspace installer, run 921258262909617)
Setup: App https://inspire-c80-walk004-8259555029405006.gcp.databricksapps.com ; GET /api/defaults 200 envSkipsSetupWizard=true build.sha=c7841cd1b5b1ad846bde396e554b89e2a2cbc6ab; served bundle index-CJWa6a3o.js sha256 27389c8da61e... = frontendBuild.jsBundle. No existing App on this build was usable (walk634n's installer run failed: App compute not ACTIVE in 5 min), so a new App was created and its compute was ACTIVE before the install. Walk run 920237988926076 (serverless, my-gcp). 0 console errors, 0 4xx/5xx on the rows below.
REQ-095_1440x900 PASS Get Started; Overall value banner y=403 above Across all runs stats y=544; Enter collapsed the stats, Space expanded them; shots reports/c75/walk004_shots/REQ-095_1440x900.png (+_collapsed)
REQ-095_1280x800 PASS same checks; shots REQ-095_1280x800.png (+_collapsed)
REQ-096_1440x900 PASS 5 run cards each with one value line: $214K, not calculated yet, $4.5M, $2.1M, not calculated yet; shot REQ-096_1440x900.png
REQ-096_1280x800 PASS same 5 cards; shot REQ-096_1280x800.png
REQ-004_1440x900 BLOCKED Measure not reached. Start New Discovery opens a 8-step wizard (Start, Path, Data, Classify, Links, Filters, Domains, Review & start); the walk typed a business name and reached step 2 (Path, "Pick one to continue"); choosing a path, then the data/catalog steps, then Review & start (where the value line and its Edit open Closed periods / Statuses) is not scripted. Walk run 283206783321785; shot reports/c75/walk004_shots/REQ-004_1440x900_stuck.png. 0 console errors, 0 4xx/5xx up to there. Not a product FAIL.
REQ-004_1280x800 BLOCKED same; shot REQ-004_1280x800_stuck.png.
REQ-022_1440x900 BLOCKED not walked: the row needs a fresh MVP generation on this App and a check of the generated MVP SQL for the selected columns and rows; no run of that length fits the 2400s budget (REQ-1088).
REQ-022_1280x800 BLOCKED same.
Not worked on: walk634n's own App (its installer failed on compute start; re-run is walk634n's), product code, my-uae/my-aws.
Next walk: script path -> pick "Discover use cases from data" -> Data step (catalog) -> ... -> Review & start in walk004b.mjs (scripts under it/, not committed), then Edit on the value line.
Lines changed: 0 src, 0 tests.
BLOCKED REQ-004 and REQ-022 not walked (wizard path to Review & start not scripted; REQ-022 needs a >5 min MVP generation); REQ-095 and REQ-096 PASS at both viewports
Cleanup (D-33): deleted App inspire-c80-walk004 (my-gcp) and its installer folder /Shared/inspire-c80-walk004. Created and none left: jobs 0 (only one-time submit runs), alerts 0, dashboards 0, Genie spaces 0. Kept: workspace folders c80_walk004_install and c80_walk004_walks under the user folder (install files and walk results, not in the D-33 list); a re-walk of REQ-004/REQ-022 needs a new install.
BLOCKED REQ-004 and REQ-022 not walked (wizard path to Review & start not scripted; REQ-022 needs a >5 min MVP generation); REQ-095 and REQ-096 PASS at both viewports
