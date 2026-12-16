walk620d (REQ-620 R01-R04)
First pass (run 259832114167464, my-gcp, walk620c): R01-R04 FAIL on both viewports. Cause: SCRIPT fault, not product. The walk was given session 179723153464736982, a "Live walk" run that failed at 100% with 0 use cases (screenshots show the Review page with "0 use cases", "Failed at 100%"), so no "Select <use case>" checkbox ever existed and waitFor/click timed out. R01 desktop/laptop also logged 403s on /api/inspire/* (transient; R02-R04 had none).
Script fix: rerun with --session 1797346039730273531 (completed 2026-12-15T15:23Z, 64 use cases).
Rerun: run 691403145633627 (my-gcp), results /Workspace/Users/amr.ali@databricks.com/c86_walk620d/walk620d_20261215T193138Z
Cleanup pending (D-33): App inspire-w620c (my-gcp), folders /Workspace/Users/amr.ali@databricks.com/c84_walk620c, /Workspace/Users/amr.ali@databricks.com/c86_walk620d (after rerun results are read).
WAITING 691403145633627 export results folder, read results.json, record R01-R04, then delete App inspire-w620c and the walk folders
