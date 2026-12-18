# wkmvp1 result (REQ-199, REQ-200, REQ-252, REQ-319, REQ-329, REQ-E2E-01)
Build: origin/dev e5168e3f0, release v1.6.2-rc.9 built from it (app zip, assets tar sha256 c13d185b...cc7b8) and installed through the workspace installer (run 917855228831068, SUCCESS) on scratch App inspire-c98-wkmvp1 (my-gcp) https://inspire-c98-wkmvp1-8259555029405006.gcp.databricksapps.com. The App did not exist before, so no job of its service principal was running.
INSTALL PASS probe run 402968293563268: served asset index-D7awpZvy.js equals the built frontend/dist index; /api/defaults 200, agentVersion v1.6.2-rc.9, envSkipsSetupWizard true (autoSetup true).
Fixture: neutral schema (customers 2000 rows, transactions 30000 rows with 12 transaction_type values, support_tickets 6000) in a catalog other than the install catalog; read granted to the walk identity group and the App service principal.
Created for D-33 cleanup: App inspire-c98-wkmvp1; schema c98_wkmvp1_inst (install); fixture schema c98_wkmvp1_fx; workspace folders inspire-install-c98-wkmvp1 and walks_wkmvp1.
Not worked: Medium and below.
JOURNEY START PASS walk run 401284256518456 (my-gcp): J01, J02, W01..W09, M01 all PASS at 1440x900, 0 console errors, 0 4xx/5xx. Discovery session 1797566068586548269 launched 03:54Z, discovery job run 298968685963183, tables: 3 neutral fixture tables.
REQ-199, REQ-200, REQ-252, REQ-319, REQ-329, REQ-E2E-01: BLOCKED-until-built, not yet walked (need discovery finished, then Build MVP with Grouping transaction_type).
WAITING 298968685963183 when discovery ends: run journey.mjs --phase review --session 1797566068586548269, then mvp.mjs --session 1797566068586548269 (both viewports), then read the six rows
