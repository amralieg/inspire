Build: Inspire App inspire-gen-c70 v1.6.2-rc.9 (my-aws), walk SP has CAN_MANAGE (granted 07:52Z). Before-inventory: app inspire-student-club-event, jobs 807289330799375 and 767341283387183, Genie space 01f1f7696e0919e8ad8f4d54e8eaaead, 13 tables in schema amr_ali_cat._inspire_student_club_walk_ai001uc006 (read from the use case notebook). No active job runs before the walk.
REQ-445.uninstall PASS Build page at 1440x900, Uninstall this use case, dialog, typed AI001UC006, confirm; page showed "Uninstalled in v2. The result tables and the history are kept." in about 3.5 min (run 848066600018443 failed on a path typo in my submit; run 983571580170423 SUCCESS; shots U01_open, U02_dialog, U03_confirm; no console errors, no 4xx/5xx; 1280x800 shot V01_post_uninstall, run 260804880304177 SUCCESS)
REQ-800 FAIL uninstall works end to end, but the Discover job 767341283387183 is left and the dialog does not say it stays (see leftovers)
REQ-800.leftovers.post app inspire-student-club-event PASS GONE (apps get: does not exist or is deleted)
REQ-800.leftovers.post job 807289330799375 PASS GONE (jobs get: does not exist)
REQ-800.leftovers.post genie space 01f1f7696e0919e8ad8f4d54e8eaaead PASS GONE (GET /api/2.0/genie/spaces/<id>: trashed; recoverable from trash)
REQ-800.leftovers.post job 767341283387183 FAIL LEFT (jobs get returns "go/inspire - Student club walk - 2026-12-13T23:35:56", type discovery, no schedule); the dialog keeps "any notebook Discover wrote" but does not name the Discover job. ISSUE Medium: either remove it or say it stays
REQ-800.leftovers.post MVP notebook PASS GONE (event folder of the session lists nothing)
REQ-800.leftovers.post 13 tables of schema _inspire_student_club_walk_ai001uc006 PASS LEFT by design (tables list returns all 13; dialog and result text: result tables and history are kept)
NOTE warehouse b00d5326d5075fa1 (inspire-gen-c70-wh) RUNNING: the scratch App's own, not an MVP resource. Nothing deleted by me.
Not worked on: other rows, fixing the Discover job leftover, merge to dev.
DONE deee4230b0535b3287094742dca43a89f61ef2b6
