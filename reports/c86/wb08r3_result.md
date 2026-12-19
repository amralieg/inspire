# wb08r3: live-walk proof for REQ-1171 REQ-1175 REQ-1177 REQ-1179 REQ-118 REQ-1180
Note wb08r3: wb08r2 install run 1113338998626447 (my-uae) failed: installer task RuntimeError at inspire_setup.py:1774 (_new_apps_access_check, called at :2612): the grants read on the install catalog got HTTP 429 (org rate limit). Infrastructure, not product. Resubmitted once on my-aws (App inspire-c98-wb08r3, 97 of 100 apps), build of origin/dev 8e6c7589c merged (v1.6.2-rc.9 dry-run).
REQ-1171 BLOCKED d3e8b1a94 - - duplicate of REQ-1128 (walkmvp4); builder q1171 changed no product code and defines no live check. Nothing to walk.
REQ-1175 BLOCKED d3e8b1a94 - - Governor operations directive (14 live sessions, W03 run id), no product behaviour; builder q1175 marked it NOT-WALKABLE.
REQ-118 BLOCKED d3e8b1a94 - - needs a Discover proposal whose key measure matches 0 rows; not reachable from the UI. Unit test rc14_key_measure_test.py 3/3 is the only evidence (builder q118).
REQ-1180 BLOCKED d3e8b1a94 - - duplicate of REQ-634 R03/R04: the dashboard UI cannot open with the walk service principal bearer; a signed-in browser is needed, and no step of mine provides one.
REQ-1177 pending - - needs a finished Discover session on the new App (R515_value_totals in walk_o.mjs); prior PASS was q1177r10 on rc.7, not current dev.
REQ-1179 pending - - needs a finished run with an infographic in the Documents list at 1440x900 and 1280x800.
WAITING build v1.6.2-rc.9-dry in progress my-aws: next drive_install.py then journey/walk_o/journey_docs
