# wkc4r2 result (continues wkc4r1, branch scratch/c98_wkc4r2, profile my-uae)
## Carried from wkc4r1 (my-gcp, now forbidden by G14; superseded by my-uae rows below)
INSTALL PASS build v1.6.2-rc.9 (dev 72ef54d30) on my-gcp scratch App inspire-c98-wkc4 (https://inspire-c98-wkc4-8259555029405006.gcp.databricksapps.com), installer run 607250083393123 SUCCESS, envSkipsSetupWizard true, deployed server sha256 equals build, landing assets match build, 0 watched-SP run
REQ-178 BLOCKED not walked: no fixture yet (see below); build rc.9 installed
REQ-518 BLOCKED not walked: needs 3 identities and a fixture; only the walk service principal (secret scope inspire_walk) is a second identity, no third
REQ-593a BLOCKED not walked: walk593a.mjs needs --session --readable --unreadable for the walk SP as non-owner; none exists
## wkc4r2 on my-uae (profile check OK; my-gcp not used)
SETUP release v1.6.2-rc.9 built locally from origin/dev feb9e7a59 (installer, inspire-app.zip, inspire-assets.tar, manifest.json) with v1.6.2 cached assets; settings JSON kept outside git; install of scratch App inspire-c98-wkc4r2 started with rc_install.py all --whole (rc_install guard, no watched-SP runs).
SECOND USER created: service principal c98-wkc4r2-user2 on the workspace (OAuth client-credentials token minted OK). Fixture schema inspire_walk_uae2_noacc.c98_wkc4r2_fx: readable_orders and readable_customers granted SELECT to that SP, restricted_salaries NOT granted.
