# c104w02s: REQ-223, REQ-229, REQ-230, REQ-232, REQ-238 (live walk on an installed dry-run build of origin/dev 522a48c5c)

Setup: dry-run release v1.6.2-rc.9 (tag key v1.6.2-rc.9-dry, leak scan 0 hits, nothing published) built from origin/dev 522a48c5c; settings ~/rcset_c104w02s.json (profile my-adp, warehouse 2ad1b26db73a7c6f, existing catalog, scratch App inspire-c98-c104w02s, workspace folder c98c104w02s).
Install: installer job run 618158438469331 on my-adp submitted 20:10:43Z (drive_install.py; state in ~/c98w/c104w02s/it/work/state.json).
Prior builders (q223n, q229n, q230n, q232n, q238n) found every row NOT-WALKABLE in the Inspire App shell (rows live in the generated MVP shell or in agent backend code); this walk proves each by its check run on the installed build.
Created (D-33 cleanup due): App inspire-c98-c104w02s, workspace folder /Users/amr.ali@databricks.com/c98c104w02s, installer job run 618158438469331, schema(s) the installer creates.


c104w02sr1: install run 618158438469331 TERMINATED:SUCCESS on my-adp; App inspire-c98-c104w02s state RUNNING (databricks apps get), deployment 01f1fb1fce751f709ccaa294a0eb6871 SUCCEEDED.
Walks submitted 20:22Z on my-adp: smoke.mjs run 2880193396785 (results /Workspace/Users/amr.ali@databricks.com/c98c104w02s/walks/c104w02sr1_smoke_20261218T202209Z), walkSetupSkipped.mjs run 851796238999767 (results .../c104w02sr1_walkSetupSkipped_20261218T202240Z).
WAITING 2880193396785,851796238999767 my-adp when they end: export both results folders (databricks workspace export-dir), record setup-skipped + smoke PASS/FAIL at 1440x900 and 1280x800 with asset hash, then run the per-row installed-build checks for REQ-223 REQ-229 REQ-230 REQ-232 REQ-238, then D-33 cleanup
