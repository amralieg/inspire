# c135h13b walk prep (REQ-1365, closes REQ-1338)
Needs no Discover session (the refusal check is on the Data step); the blocker is the walk fixture, not the session.
Needs: a schema S in a catalog C where the walk identity (inspire_test_nonadmin) has NO catalog-level SELECT (inherited SELECT makes every table readable; Unity Catalog has no deny), with
  readable_t: walk identity USE CATALOG, USE SCHEMA, SELECT on it; App SP SELECT + READ METADATA
  locked_t:   App SP SELECT + READ METADATA only; the walk identity nothing on the table
Create both with CTAS from the c133k2_fx tables (customers, orders). Drop S when done (D-33).
Run (from app/scripts/live_walk, my-aws, App inspire-walk-c134w1, both viewports are run by rowwalk):
  python3 submit_walk.py --profile my-aws --app <App URL> --base <workspace walks folder> --grant-app-sp <App SP client id> walk593refusal.mjs c135h13b_r01 -- --catalog C --schema S --unreadable C.S.locked_t --readable C.S.readable_t
Expected, per viewport (1440x900, 1280x800): locked_t row listed (count 1), text has no "Accessible", has "No access" and "Ask <owner> for SELECT", no checkbox, no clipped content; readable_t has exactly 1 checkbox; 0 console errors, 0 page errors, 0 4xx/5xx. Shots: shots/R01_593a_refusal_<viewport>.png (row id R01_593a_refusal; rename to REQ-1365 in the evidence).
Expected values from SQL: readable_t and locked_t row counts equal customers and orders in c133k2_fx at the time of the CTAS (record them then).
Dry-run: test/walk593a.test.mjs needs playwright (not installed on this box), so it runs in CI/serverless only.
