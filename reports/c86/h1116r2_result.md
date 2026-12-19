# h1116r2 (continues h1116r1; my-gcp; App inspire-c98-h1116, url https://inspire-c98-h1116-8259555029405006.gcp.databricksapps.com, SP 4d7411c9-f694-4547-9922-0d49ddca257c)
REQ-1116 FIXED origin/dev 603d20ceb (fix 0f84dce40 + test 603d20ceb: the App principal grant plan carries USE CATALOG, USE SCHEMA, SELECT, READ METADATA; both reachable from origin/dev). No new code needed. Live Build MVP walk on my-gcp still to run.
Installer run 426497896004355 TERMINATED SUCCESS (App RUNNING, build v1.6.2-rc.9 dry-run from origin/dev 93d269b0d).
Start walk (wizard to Discover launch, desktop 1440x900, fixture c98_data1410g.fx) submitted: run 423450930426060, results /Workspace/Users/amr.ali@databricks.com/walks_h1116r1/h1116r1_20261219T113408Z. Next: read the session id, then run mvp.mjs --storage-only on desktop and laptop for R01, then delete the App (D-33).
NOT WORKED ON: R01 wizard walk at 1440x900 and 1280x800, D-33 cleanup of App inspire-c98-h1116.
Start walk 423450930426060 TERMINATED SUCCESS: J01..W09, M01 all PASS desktop (session 1797680264005850215, discovery run 355958671685780, launched 11:38Z).
Discovery run 355958671685780 still RUNNING at 11:45Z, so R01 (mvp.mjs --storage-only, both viewports) not yet walked. NOT WORKED ON: R01 walk, D-33 cleanup of App inspire-c98-h1116.
WAITING 355958671685780 my-gcp when discovery is TERMINATED:SUCCESS run mvp.mjs --session 1797680264005850215 --storage-only at desktop and laptop via submit_walk.py (--base /Workspace/..., '--' before walk args), then delete App inspire-c98-h1116 and record in result
