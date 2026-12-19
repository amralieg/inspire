# v592 result (REQ-592)

Branch scratch/c98_v592 from origin/dev 56d14ea0e.
Note: the brief's "gap" text (Copy button clipboard text, permission dialog statement box) does not match the REQ-592 ledger row (prompt-cache hit % and $ saved). The walk covers the REQ-592 acceptance (the [data-prompt-cache] line); the permission-dialog Copy and statement box are walked as an extra check in the same session.
Build: dry-run release v1.6.2-rc.8-dry from 56d14ea0e (leak scan 0 hits, nothing published), into existing scratch App inspire-c98-wk1 (my-gcp), catalog c98_wk8_inst.
Installer run 839820576464772 submitted 14:44Z on my-gcp.
Local state: settings ~/rcset_v592.json, work /home/amr.ali/c98w/v592/work, SDK venv /home/amr.ali/c98w/v592/venv (run drive_install.py and walks with it).
D-33 list: workspace folder /Users/amr.ali@databricks.com/c98v592; installer job runs; any discovery run folders. The App inspire-c98-wk1 is reused, not deleted (D-C109-1).
WAITING 839820576464772 my-gcp when it is TERMINATED:SUCCESS, start a discovery journey (app/scripts/live_walk/journey.mjs v592 -- --phase start), then walk REQ-592 at 1440x900 and 1280x800 with rowwalk.mjs (copy walkc104w48.mjs row 592 from origin/scratch/c98_c104w48r2) plus the permission dialog Copy/statement box.

## v592r1
Installer run 839820576464772 TERMINATED:SUCCESS (my-gcp); App inspire-c98-wk1 URL https://inspire-c98-wk1-8259555029405006.gcp.databricksapps.com. Walk scripts added: app/scripts/live_walk/walkc104w48.mjs (row 592, copied), walk592perm.mjs (permission dialog Copy and statement box).
Journey start run 514805811737500 (my-gcp) submitted 14:53Z; results folder /Workspace/Users/amr.ali@databricks.com/c98v592r1/v592r1_20261219T145322Z (meta.session in results.json).
D-33 list: workspace folder /Users/amr.ali@databricks.com/c98v592r1 and c98v592; App inspire-c98-wk1 reused (kept per D-C109-1).
WAITING 514805811737500 my-gcp when TERMINATED:SUCCESS, read session from results.json, run walkc104w48.mjs --row 592 --session <id> and walk592perm.mjs via submit_walk.py (--base /Workspace/..., '--' before script args), then fetch shots to reports/c86/shots/REQ-592_<viewport>.png
