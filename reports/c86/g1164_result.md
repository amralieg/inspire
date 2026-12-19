REQ-1164 ON-DEV origin/dev d28e84d1d: not a product defect. Ledger row: "R01 fail is walk setup order, not product" (walk593k read the table before the revoke). Product fix (REQ-593a: unreadable table listed, not Accessible, not tickable, "No access", who to ask for SELECT) is on dev (e21f599ea, 5c8261d21). No code change, no new test (r593DataGrid.ui.test.mjs and c38d02DataAccess.test.mjs cover both states).
R01_593a_refusal_desktop PASS 1440x900 (prior attempt q1164r2, walk run 1101148647505856 on my-adp, build of dev 5a64e1fb6, evidence commit c22e6feb9).
R01_593a_refusal_laptop PASS 1280x800 (same run).
walk593a (both viewports) UNPROVEN: needs --session of an owner-launched run on a scratch App. Plan on my-gcp: build + install dry-run release (rcset_g1164), run a discovery as owner, then submit walk593a.mjs with --session.
SETUP: wheel build in progress on inspire-w6 (my-gcp); settings ~/rcset_g1164.json.
WAITING build-g1164 my-gcp build wheels, assemble dry-run release, drive_install.py as inspire-c98-g1164, start owner discovery, submit walk593a.mjs -- --session <run id> at both viewports, D-33 cleanup
