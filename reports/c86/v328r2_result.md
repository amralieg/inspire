# v328 result (REQ-328)

Install: origin/dev 56d14ea0e built as dry-run v1.6.2-rc.9 (leak scan 0 hits), installer run 900446690498994 on my-gcp into scratch App inspire-c98-v328 (catalog c98_wk8_inst, workspace folder /Users/amr.ali@databricks.com/c98v328/v1.6.2-rc.9).
Next: when the run is SUCCESS, walk the permission dialog (app/scripts/live_walk/walk300_408.mjs pattern: Copy clipboard text, scrollable [data-permission-box]) at 1440x900 and 1280x800 via submit_walk.py, shots to reports/c86/shots/REQ-328_<viewport>.png; then delete the App, jobs and folder (D-33).


Run 900446690498994 (my-gcp) FAILED: installer step_create_app_and_find_sp: "Failed to create app inspire-c98-v328. Workspace 8259555029405006 has reached the maximum limit of 100 apps." (infrastructure quota). my-aws also has 100 apps; my-adp barred; resubmitted once on my-uae (99 apps) as scratch App inspire-c98-v328r1, catalog vibe_airline_v509, folder /Users/amr.ali@databricks.com/c98v328r1/v1.6.2-rc.9, build v1.6.2-rc.9 from origin/dev 56d14ea0e.
Cleanup owed (D-33): delete App inspire-c98-v328r1 and its jobs on my-uae, workspace folder c98v328r1, and the schema the installer created in vibe_airline_v509.


Run 515046447478017 (my-uae) FAILED: installer step_create_app_and_find_sp: "Workspace 3642885996758754 has reached the maximum limit of 100 apps" (infrastructure quota; my-uae had 100 apps at that moment, now 99). Resubmitted once on my-uae as scratch App inspire-c98-v328r2, catalog vibe_airline_v509, folder /Users/amr.ali@databricks.com/c98v328r2/v1.6.2-rc.9, build v1.6.2-rc.9 (dry-run) from origin/dev 56d14ea0e, installer run 751014292120637.
Cleanup owed (D-33): App inspire-c98-v328r2 and its jobs on my-uae, folder c98v328r2, installer-created schema in vibe_airline_v509; v328r1's App never got created.

WAITING 751014292120637 my-uae check run result; if SUCCESS walk REQ-328 dialog (Copy clipboard text, scrollable [data-permission-box]) at 1440x900 and 1280x800 via submit_walk.py (--base /Workspace/..., '--' before walk args) on my-uae, then D-33 cleanup
