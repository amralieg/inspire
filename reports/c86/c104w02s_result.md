# c104w02s: REQ-223, REQ-229, REQ-230, REQ-232, REQ-238 (live walk on an installed dry-run build of origin/dev 522a48c5c)

Setup: dry-run release v1.6.2-rc.9 (tag key v1.6.2-rc.9-dry, leak scan 0 hits, nothing published) built from origin/dev 522a48c5c; settings ~/rcset_c104w02s.json (profile my-adp, warehouse 2ad1b26db73a7c6f, existing catalog, scratch App inspire-c98-c104w02s, workspace folder c98c104w02s).
Install: installer job run 618158438469331 on my-adp submitted 20:10:43Z (drive_install.py; state in ~/c98w/c104w02s/it/work/state.json).
Prior builders (q223n, q229n, q230n, q232n, q238n) found every row NOT-WALKABLE in the Inspire App shell (rows live in the generated MVP shell or in agent backend code); this walk proves each by its check run on the installed build.
Created (D-33 cleanup due): App inspire-c98-c104w02s, workspace folder /Users/amr.ali@databricks.com/c98c104w02s, installer job run 618158438469331, schema(s) the installer creates.

WAITING 618158438469331 my-adp when it ends: read it/work/installer_out.txt (rerun drive_install wait via R.wait), confirm App RUNNING and setup wizard skipped (defaults endpoint), then walk smoke.mjs at 1440x900 and 1280x800 and run the per-row installed-build checks
