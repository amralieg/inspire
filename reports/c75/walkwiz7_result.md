# walkwiz7 result
Base: scratch/c80_walkwiz6 merged with origin/dev (already up to date). App inspire-c79-walkwiz1 on my-adp (session 1797327412483716175). No job of the App service principal was running at 10:22Z (0 active runs matched its client id). No product code changed; one walk-script change (wait for "Loading the steps/use case" before each wizard step), commit "test: walkwiz6 wizard walk waits for step loading".
Walkwiz6 run 931399893120213 (from walks_c80wiz6/wiz6explore_20261215T100533Z): only B01 and B02 recorded (wizard opened while still "Loading the steps"; Next never present, so the walk stopped). B03 screenshot showed a Permission Required modal: the App cannot read its source tables.
Grants run by me on the scratch catalog vibe_dryrun_smoke_v2 for the App service principal: USE CATALOG, USE SCHEMA, SELECT, then ALL PRIVILEGES (SHOW GRANTS confirmed). The wizard still says "The App cannot read the access policies of the source table" (inspire_lib.implement_abac_denied_sentence: the denial text matched "does not have .+ on ", so the App's ABAC/policy read is denied by something other than catalog privileges). The Details panel with the exact GRANT was not captured.
Runs (my-adp): 882425784073473 SUCCESS (wizard still loading, B02 only); 639871316912076 FAILED rc=1 after B03 (TimeoutError in the walk); 395386987907365 FAILED rc=1 after B03 (same, after ALL PRIVILEGES grant). Results folders: /Workspace/Users/amr.ali@databricks.com/walks_c81wiz7/wiz7explore{,2,3}_*; shots B01..B03 desktop.
Rows (per viewport; the laptop viewport did not run in runs 2 and 3 because the walk died on desktop):
WIZ-B01 review list desktop PASS 15 use cases, no console errors, run 639871316912076, shot B01_review_desktop.png
WIZ-B01 review list laptop PASS run 882425784073473 (1280x800), shot B01_review_laptop.png
WIZ-B02 wizard step 1 "How to build" desktop PASS run 639871316912076, shot B02_wizard_desktop.png
WIZ-B02 wizard step 1 laptop FAIL/inconclusive: still "Loading the steps" in run 882425784073473 (before the wait fix); not re-run
WIZ-B03 wizard step 2 "What" desktop FAIL permission gate: Next unusable until the App can read the source table policies, runs 639871316912076 and 395386987907365, shot B03_wizard_desktop.png
WIZ-B04..B13 desktop/laptop BLOCKED behind B03
REQ-054 desktop BLOCKED no built MVP (--launch not run; wizard rows did not PASS)
REQ-054 laptop BLOCKED same
REQ-062 desktop BLOCKED same
REQ-062 laptop BLOCKED same
Cleanup (D-33): I created no App, job, alert, dashboard or Genie space (walk runs are one-time runs). Kept: the grants above (the next attempt needs them; revoke with REVOKE ALL PRIVILEGES ON CATALOG vibe_dryrun_smoke_v2 FROM the App principal if not needed) and the three results folders under walks_c81wiz7 (evidence). Deleted: none. Local clone is under my own work folder.
Next: capture the Details panel text on B03 (expand "Details"/"Permission Required > Advanced" in the walk and save innerText) to get the exact GRANT the App needs, apply it, then rerun with --launch.
BLOCKED wizard step 2 denies the App read of source table policies despite ALL PRIVILEGES on the catalog; exact required grant not yet known
