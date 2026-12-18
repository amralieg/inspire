# wkx3 result (live walk of REQ-124, 133, 152, 210, 213, 225, 0850 on a dev install)
Build: origin/dev e5168e3f0, release v1.6.2-rc.9 built locally (installer/release.py build, shared assets tar sha256 258074546718063c...e5436b0), imported next to the installer in a workspace folder on my-adp.
App: scratch App inspire-c98-wkx3 on my-adp, https://inspire-c98-wkx3-7405617889454112.12.azure.databricksapps.com, installed through the workspace installer (run 78683595235493, SUCCESS). The App did not exist before, so no job of its service principal was running.
INSTALL PASS probe run 897462678102253: served asset index-D7awpZvy.js equals the built frontend/dist index.html reference; /api/defaults 200, agentVersion v1.6.2-rc.9, envSkipsSetupWizard true, autoSetup true.
REQ-0850 BLOCKED not a UI row (process row: "give the 6th slot the next High issue"). Its stated blocker REQ-0851 (a dev install fails or shows the wizard) is PASS on build e5168e3f0: install run 78683595235493 SUCCESS, wizard skipped (probe run 897462678102253).
REQ-213 BLOCKED not UI-walkable: it is the full Python suite (35 failures list); suites may not run on my-adp (Governor 13 lever 4), so the coordinator's CI shard on my-gcp or my-uae is the proof.
REQ-225 BLOCKED not UI-walkable: same, full Python suite (22 failures list); coordinator CI on my-gcp or my-uae.
Fixtures: two neutral tables (orders 2000 rows, customers 50 rows) in a scratch schema; USE CATALOG, USE SCHEMA, SELECT granted to the App service principal and the walk principal.
Discovery: journey start walk run 24658981954795 (my-adp, tables orders + customers) launches the discovery session; REQ-124 (scoped build starts), REQ-133 (long page question still publishes), REQ-152 (Ask panel on with no Genie space) and REQ-210 (published App keeps its name, no candidate view in Genie definitions) each need a built MVP App from that session, so they are not walked yet.
Not worked: Medium and below.
WAITING 24658981954795 read its results folder for the session id, then journey review, mvp build, and the REQ-124/133/152/210 row walks
