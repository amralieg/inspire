REQ-288 FIXED-ON-DEV (5a1aa683a, fail-first f41871ba3; entityMatching + rc2_work_drawer_undo + rc2_write_gate 18/18 on f8b593a78, copied from f288) READY-TO-WALK
Build: v1.6.2-rc.9-dry from branch scratch/c98_f288r1s (tip = f288 work, no code delta); settings ~/rcset_f288r1s.json (my-gcp, catalog c98_wk8_inst, App inspire-c98-c105r645 existing, not created).
Installer job on my-gcp started 21:37Z (drive_install.py, assets extracted from tar into it/assets first; passing the tar itself fails the cli zip sha check).
Next: when install run SUCCESS, walk mvpwalk288.mjs (needs a built entity-matching MVP in the App) via submit_walk.py, both viewports, hash check, screenshots under walks/f288/.
WAITING 118906263344663 my-gcp installer run; on SUCCESS check served asset hash = build hash, then submit app/scripts/live_walk/mvpwalk288.mjs with submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/c98f288r1s/walks)
