# v225r2 (REQ-225) live walk of the permission dialog gap
Note: the ledger row is the Python gate files (v146..v218, no UI surface, PASS on serverless in c104w29). The gap walked here: Copy button clipboard text and scrollable statement box in the Permission Required dialog (PermissionRequired.jsx, [data-permission-box]).
Build: dry-run v1.6.2-rc.9 of origin/dev 56d14ea0e, profile my-gcp, installer run 320688043203302 (TERMINATED SUCCESS), App inspire-c98-v225 RUNNING.
Walk script: app/scripts/live_walk/walk225.mjs (both viewports 1440x900 and 1280x800, shots REQ-225_<viewport>.png). Walk run 1063342054879973 submitted; results folder /Workspace/Users/amr.ali@databricks.com/walks/v225r2_20261219T143437Z.
Next: read the run result, export shots to reports/c86/shots/, check served asset hash against the build, write the REQ-225 row, then D-33 delete App inspire-c98-v225 and its walk folder.
WAITING 1063342054879973 my-gcp read walk run result and results.json, copy shots, write the REQ-225 PASS|FAIL row, then delete the App
