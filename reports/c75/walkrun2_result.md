# walkrun2 result (my-adp, scratch App inspire-c76-walkdev3, serves dev 216e52f09; base walkrun1 0beb70a52)
Fixture: schema c79_walkfix in an existing scratch catalog (creating a catalog failed: "Cannot create 1 Catalog(s) in Metastore ... (estimated count: 1002, limit: 1000)"), tables orders (5000 rows), customers (200), products (50). Grants to the App service principal, all SUCCEEDED: USE CATALOG, BROWSE, READ METADATA on the catalog; USE SCHEMA, SELECT, READ METADATA on the schema. No job of the App's service principal was running when the walk was submitted.
Step 1: Discover start walk (journey.mjs --phase start via submit_walk.py, my-adp) submitted as run 334051405703142, results folder /Workspace/Users/<me>/walks/w2start_20261215T004032Z.
REQ-024 BLOCKED not yet walked: needs session id from run 334051405703142 and valued use cases.
REQ-065 BLOCKED not yet walked: needs a built MVP App (Build MVP after valued use case).
REQ-048 BLOCKED not yet walked: same.
NOT worked: Build MVP, the three row walks (waiting on the Discover session).
WAITING 334051405703142 export results folder, read session id from results.json, run journey --phase review --session <id> --wait, then Build MVP and the three row walks at both viewports
