# v654 (REQ-654), live walk on my-aws

Brief note: the brief names the Copy-button clipboard and scrollable statement box as the REQ-654 gap; in the ledger those belong to REQ-300 (Permission Required dialog). REQ-654 (value at stake capped, no impossible figure) is walked as the ledger defines it; the REQ-300 gap is walked too with walk300_408.mjs (shots REQ-300_<viewport>.png).
Build: dry-run release v1.6.2-rc.9 of branch scratch/c98_v654 (origin/dev 56d14ea0e plus installer fix 15cde772b), leak scan 0 hits, nothing published.
FIX 15cde772b: root cause, installer called Create first and at the 100-App limit the error "maximum limit" hid "already exists", so the reused App could not be updated in place (installer run 518705438458423 FAILED). Now the App is looked up and updated. Test test_req654_an_existing_app_is_updated_in_place_when_the_workspace_is_at_the_app_limit fails before, passes after; test_setup 141 pass.
Install: installer run 658460127322349 on my-aws into existing scratch App inspire-c98-c104w09, still RUNNING at 14:47Z.
Created (D-33): nothing new; App inspire-c98-c104w09 is reused and left (never deleted, my-aws is at the App limit).
WAITING 658460127322349 my-aws when it ends SUCCESS: check served asset hash, find a completed session on the App (or run Discover), run walkc104w12r4.mjs for REQ-654 and walk300_408.mjs for the REQ-300 gap at 1440x900 and 1280x800 via submit_walk.py --base /Workspace/...
