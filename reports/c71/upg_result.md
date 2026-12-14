# upg: REQ-UPG-01 forward compatibility, v1.6.0 -> origin/dev 0008202c1 (my-gcp, scratch App inspire-upg-c72, schema amrali_cat._inspire_upg_c72)
REQ-UPG-01-install160 PASS v1.6.0 release installer; App https://inspire-upg-c72-8259555029405006.gcp.databricksapps.com serves agentVersion v1.6.0, envSkipsSetupWizard true (3 install attempts: first needed the catalog readable by the App, second the App compute to be ACTIVE, third CREATE SCHEMA on the catalog for the App SP; each was a prerequisite the installer named, not a bug)
REQ-UPG-01-seed PASS on v1.6.0: Discover run (session 179723153464736982, ready 100%, use cases incl. N01-U01), business profile "Upgrade check profile" saved (id 6973b79d-87dc-4d7a-9dd3-5567d07cc638)
REQ-UPG-01-upgrade PASS install_sha.py 0008202c1 (run 14798951249770 SUCCESS) onto the same App and schema; served agentVersion v1.6.2-rc.7, bundle index-DNdoP8L7.js vs build index-DNdoP8L7.js
REQ-UPG-01-no-wizard PASS post upgrade 1440x900 and 1280x800: no setup wizard text, 0 console errors, 0 4xx/5xx (walk recon_post, screenshots post_home_desktop/laptop in the workspace walks folder)
REQ-UPG-01-session-kept PASS /api/inspire/sessions, /session and /usecases return the same session, status ready 100%, same use case rows as before the upgrade (API level)
REQ-UPG-01-profile-kept PASS /api/inspire/profiles returns the saved profile with the same id and name after the upgrade
REQ-UPG-01-new-run BLOCKED not run: time budget ran out after the upgrade build
REQ-UPG-01-ui-open-session BLOCKED not clicked: only the home page was opened in the browser; session and use cases were checked through the API
REQ-UPG-01-settings-selection BLOCKED not seeded: no per-use-case value answers or implement settings were saved on v1.6.0 (answers returned {} before and after), so "settings" is covered only by the business profile
REQ-UPG-01-pre-shots BLOCKED pre-upgrade screenshots exist only as the pre home page; no per-row screenshot named by id for session/use-case rows
Notes: harness retargeted to my-gcp in /home/amr.ali/c72/upg/harness (build/guard scripts recovered from git history 6afc8cf0a, walk_task.sh from 496b89aad; not committed here). Grants made for scratch use only: App SP CREATE SCHEMA and SELECT on scratch catalog schemas, CAN_MANAGE on the App's notebook folder; walk SP CAN_USE on the App, warehouse and scratch schemas. v1.6.0 Discover on a fresh App failed first with PERMISSION_DENIED on the published notebook for the App SP until CAN_MANAGE on its folder was granted: possible installer gap, not investigated.
Not worked on: new-run start, UI open of session/use cases, value answers and implement settings, fixes (none needed for the checks that ran).
BLOCKED partial: new run, UI open of session, settings/selection beyond profile
