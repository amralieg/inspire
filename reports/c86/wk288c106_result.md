# wk288c106r1 (REQ-288 live walk), dev f039e503e, profile my-gcp
Earlier walks: q288r1 found a fresh base install is NOT walkable for REQ-288 (row, drawer and batch Unmerge exist only in a built entity-matching MVP App); a walk needs discovery plus Build MVP, then mvpwalk288.mjs.
Build: dry-run release v1.6.2-rc.6 of dev f039e503e, settings ~/rcset_wk288c106r1.json (catalog c98_wk8_inst, App inspire-c98-wk288c106r1, workspace folder c98wk288c106r1).
Install attempt 1: run 753329934316379 INTERNAL_ERROR (App compute still STARTING after 5 min; compute ACTIVE afterwards). Resubmitted once on my-gcp: run 27127223954533.
Created for D-33 cleanup: App inspire-c98-wk288c106r1, schemas created by the installer in c98_wk8_inst, workspace folder /Users/<me>/c98wk288c106r1.
REQ-288 WAITING no verdict yet
WAITING 27127223954533 my-gcp when the installer run is SUCCESS: databricks apps get inspire-c98-wk288c106r1 (RUNNING, setup wizard skipped), then journey.mjs --phase start with fixture tables, review, Build MVP (mvp.mjs), then mvpwalk288.mjs via submit_walk.py at 1440x900 and 1280x800, then D-33 cleanup
