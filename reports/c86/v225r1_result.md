# v225 (REQ-225) live walk
Note: the REQ-225 ledger row is the Python gate files (v146..v218), no UI surface; the brief's gap (Copy button clipboard text, scrollable statement box in the permission dialog) is walked on the installed App (component UcPermissionErrorHelp, button "Copy message for admin").
Build: dry-run v1.6.2-rc.9 of origin/dev 56d14ea0e (leak scan 0 hits, nothing published), profile my-gcp, existing catalog c98_wk8_inst, scratch App inspire-c98-v225, settings ~/rcset_v225.json, work /home/amr.ali/c98w/v225 (Arclet inspire-w17).
Installer run 320688043203302 submitted 14:14Z. Next: when TERMINATED SUCCESS, walk at 1440x900 and 1280x800 (submit_walk.py, --base /Workspace/...), shots reports/c86/shots/REQ-225_<viewport>.png, then D-33 delete App inspire-c98-v225.
WAITING 320688043203302 my-gcp read installer run result, then walk the permission dialog Copy button and statement box at both viewports
Installer run 320688043203302 TERMINATED SUCCESS on my-gcp (read at 14:30Z); App inspire-c98-v225 RUNNING.
Walk script app/scripts/live_walk/walk225.mjs (permission dialog Copy button clipboard + scrollable statement box; server refusal stubbed in the browser, dialog/clipboard/box are the installed build's own). Submitted run 109116448113140 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/walks_v225r1/v225r1_20261219T143413Z.
WAITING 109116448113140 my-gcp read walk results (export-dir results folder), record REQ-225 row per viewport with shots in reports/c86/shots, then D-33 delete App inspire-c98-v225
