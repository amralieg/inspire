# v592 result (REQ-592)

Branch scratch/c98_v592 from origin/dev 56d14ea0e.
Note: the brief's "gap" text (Copy button clipboard text, permission dialog statement box) does not match the REQ-592 ledger row (prompt-cache hit % and $ saved). The walk covers the REQ-592 acceptance (the [data-prompt-cache] line); the permission-dialog Copy and statement box are walked as an extra check in the same session.
Build: dry-run release v1.6.2-rc.8-dry from 56d14ea0e (leak scan 0 hits, nothing published), into existing scratch App inspire-c98-wk1 (my-gcp), catalog c98_wk8_inst.
Installer run 839820576464772 submitted 14:44Z on my-gcp.
Local state: settings ~/rcset_v592.json, work /home/amr.ali/c98w/v592/work, SDK venv /home/amr.ali/c98w/v592/venv (run drive_install.py and walks with it).
D-33 list: workspace folder /Users/amr.ali@databricks.com/c98v592; installer job runs; any discovery run folders. The App inspire-c98-wk1 is reused, not deleted (D-C109-1).

## v592r1
Installer run 839820576464772 TERMINATED:SUCCESS (my-gcp); App inspire-c98-wk1 URL https://inspire-c98-wk1-8259555029405006.gcp.databricksapps.com. Walk scripts added: app/scripts/live_walk/walkc104w48.mjs (row 592, copied), walk592perm.mjs (permission dialog Copy and statement box).
Journey start run 514805811737500 (my-gcp) submitted 14:53Z; results folder /Workspace/Users/amr.ali@databricks.com/c98v592r1/v592r1_20261219T145322Z (meta.session in results.json).
D-33 list: workspace folder /Users/amr.ali@databricks.com/c98v592r1 and c98v592; App inspire-c98-wk1 reused (kept per D-C109-1).

## v592r2
Branch scratch/c98_v592r2 from origin/scratch/c98_v592r1. Journey run 514805811737500 TERMINATED:SUCCESS (my-gcp), session 1797692232058633076 (journey launched run 319338953051798).
Walk runs submitted on my-gcp against App inspire-c98-wk1 (no job of its service principal was active): row 592 walk (walkc104w48.mjs --row 592 --session 1797692232058633076) run 646003733832572, results /Workspace/Users/amr.ali@databricks.com/c98v592r2/v592r2_20261219T150255Z; permission dialog walk (walk592perm.mjs) run 438697132699685, results /Workspace/Users/amr.ali@databricks.com/c98v592r2/v592r2perm_20261219T150451Z.
D-33 list: workspace folders /Users/amr.ali@databricks.com/c98v592, c98v592r1, c98v592r2; App inspire-c98-wk1 reused, kept (D-C109-1).
WAITING 646003733832572,438697132699685 my-gcp when both are TERMINATED, read results.json in both results folders, fetch shots to reports/c86/shots/REQ-592_<viewport>.png, write one PASS|FAIL line per row (REQ-592, REQ-592_perm), commit, push, then delete the three workspace folders (D-33) and report DONE

## v592r3
Run states: 646003733832572 TERMINATED:SUCCESS, 438697132699685 TERMINATED:FAILED (walk task failed on its assertion, not on infrastructure: the walk ran to the end, rc=1; no resubmit).
REQ-592 PASS build v1.6.2-rc.8-dry (from dev 56d14ea0e), App https://inspire-c98-wk1-8259555029405006.gcp.databricksapps.com, run 646003733832572, session 1797692232058633076: opened the run view at 1440x900 and 1280x800, the [data-prompt-cache] line (hit % and $ saved) shown, 0 console errors, 0 page errors, no 4xx/5xx; shots reports/c86/shots/REQ-592_1440x900.png and REQ-592_1280x800.png.
REQ-592_perm FAIL run 438697132699685: at both viewports the walk ticked catalog amrali_cat (row shows "Accessible", no partly readable catalog exists) and pressed Next; POST /api/run/check returned 403 with unreadable=[] so [data-permission-dialog] never rendered ("BLOCKED: no permission dialog raised"). Copy clipboard text and the statement box were therefore not exercised. Repro: walk592perm.mjs with a.catalog=amrali_cat on inspire-c98-wk1. First files to look at: app/scripts/live_walk/walk592perm.mjs (needs a catalog the App service principal reads only in part, [data-catalog-partial]) and the /api/run/check handler (403 with an empty unreadable list shows no dialog). Shots reports/c86/shots/REQ-592_perm_1440x900.png and REQ-592_perm_1280x800.png.
D-33: deleted workspace folders /Users/amr.ali@databricks.com/c98v592, c98v592r1, c98v592r2 (see below if a delete was refused). App inspire-c98-wk1 reused, kept (D-C109-1). No other jobs, alerts, dashboards or Genie spaces created.
