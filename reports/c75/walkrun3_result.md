# walkrun3 result (my-adp, scratch App inspire-c76-walkdev3, serves dev 216e52f09; base walkrun1 0beb70a52)
Carried from walkrun2: its start walk (run 334051405703142) FAILED at W03/W04, not a product fault of the grants to the App: POST /api/run/check returned 403 "You can't read 3 source tables" because that check runs as the walking person, the walk service principal, which had no SELECT on the fixture.
Fix this attempt: granted the walk service principal USE CATALOG, BROWSE on the scratch catalog and USE SCHEMA, SELECT, READ METADATA on fixture schema c79_walkfix (tables orders 5000 rows, customers, products); all SUCCEEDED (SHOW GRANTS confirmed). App SP grants from walkrun2 are still present. No job of the App's service principal was running at submit.
Step 1: Discover start walk (journey.mjs --phase start, my-adp) submitted as run 764171595106396, results folder /Workspace/Users/<me>/walks/w3start_20261215T014130Z.
REQ-024 BLOCKED not yet walked: needs the session id from run 764171595106396 and valued use cases.
REQ-065 BLOCKED not yet walked: needs a built MVP App.
REQ-048 BLOCKED not yet walked: same.
NOT worked: Build MVP and the three row walks (waiting on the Discover session).
WAITING 764171595106396 export results folder w3start_20261215T014130Z, read session id from results.json (if W03 is PASS), run journey --phase review --session <id> --wait, then Build MVP and the three row walks at both viewports
