# wb08r2: live-walk proof for REQ-1171 REQ-1175 REQ-1177 REQ-1179 REQ-118 REQ-1180
Note wb08r2: wb08r1 install run 872854374606102 failed on my-gcp: 'Workspace has reached the maximum limit of 100 apps' (infrastructure; inspire_setup.py:1473). my-aws is also at 100 apps. Resubmitted once on my-uae, build of origin/dev dbd05b7cc merged (v1.6.2-rc.9 dry-run), catalog amrali_semunity, App inspire-c98-wb08r2.
Build: dry-run installer of origin/dev d3e8b1a94 (v1.6.2-rc.9), scratch App inspire-c98-wb08r1 on my-gcp. wb08 left no run id (its install state was on another Arclet), so this session built and installed afresh.
REQ-1171 BLOCKED d3e8b1a94 - - duplicate of REQ-1128 (walkmvp4); builder q1171 changed no product code and defines no live check. Nothing to walk.
REQ-1175 BLOCKED d3e8b1a94 - - Governor operations directive (14 live sessions, W03 run id), no product behaviour; builder q1175 marked it NOT-WALKABLE.
REQ-118 BLOCKED d3e8b1a94 - - needs a Discover proposal whose key measure matches 0 rows; not reachable from the UI. Unit test rc14_key_measure_test.py 3/3 is the only evidence (builder q118).
REQ-1180 BLOCKED d3e8b1a94 - - duplicate of REQ-634 R03/R04: the dashboard UI cannot open with the walk service principal bearer; a signed-in browser is needed, and no step of mine provides one.
REQ-1177 pending - - needs a finished Discover session on the new App (R515_value_totals in walk_o.mjs); prior PASS was q1177r10 on rc.7, not current dev.
REQ-1179 pending - - needs a finished run with an infographic in the Documents list at 1440x900 and 1280x800.
WAITING 1113338998626447 my-uae installer run of v1.6.2-rc.9 into App inspire-c98-wb08r2 (folder c98wb08r2): when SUCCESS, get the App URL, run journey.mjs --phase start via submit_walk.py --profile my-uae (--base /Workspace/Users/amr.ali@databricks.com/walks), then walk_o.mjs (REQ-1177) and journey_docs.mjs (REQ-1179) on the finished session; then delete App, jobs, folder, work files (D-33)
