# wb51r1 result: live-walk proof for REQ-646 REQ-647 REQ-649 REQ-651 REQ-655 REQ-656
Build: dry-run v1.6.2-rc.9-dry from origin/dev d3e8b1a94 (0 leak hits), scratch App inspire-c98-wb51 on my-gcp (installer run 602259379413675 SUCCESS), catalog c98_wk8_inst.
Created for cleanup (D-33): App inspire-c98-wb51, workspace folder c98wb51 and c98wb51r1walks, schema _inspire in c98_wk8_inst, fixture schema c98_wk8_data.c98_wb51r1.
Builder notes (unverified leads): 649 and 656 had no live walk before; 646/647/651/655 have earlier builder runs.
Submitted on my-gcp against App inspire-c98-wb51 (fixture tables c98_wk8_data.c98_wb51r1.orders, customers; App SP and account users granted):
- REQ-646 walk646.mjs run 178494741635409, folder /Workspace/Users/amr.ali@databricks.com/c98wb51r1walks/wb51r1_646_20261219T084233Z
- REQ-647 journey.mjs --stop-after domains run 886265180834936, folder .../wb51r1_647_20261219T084421Z
- Journey start (launches Discover; session id feeds REQ-651, REQ-655, REQ-656) run 169466745616377, folder .../wb51r1_start_20261219T084600Z
Not yet walked: REQ-649 (needs a both-paths DOM-diff walk script), REQ-651, REQ-655, REQ-656 (need the session from the start run and a finished Discover run).
WAITING 169466745616377,178494741635409,886265180834936 my-gcp when SUCCESS: export each folder (databricks workspace export-dir), record 646 and 647 rows with screenshots and asset hash vs build; read the session id from the start run, wait for its Discover run, then submit walk651.mjs and walk655.mjs (--session ID), journey_docs.mjs for REQ-656 (count Excel columns), write a REQ-649 walk; then delete App inspire-c98-wb51, folders, schemas (D-33)
