# c104w74s (REQ-076, REQ-079, REQ-091, REQ-092)

Code audit: all four rows have code and tests on origin/dev (REQ-076 ba5883d46; REQ-079 ddb1691bf; REQ-091 1a6a6e12f/46f1a5f72; REQ-092 ca7d8ccfd, 9e191b115). No source change needed so far: 0 lines added/removed (src, tests). Each row still needs its live walk.

Build: dry-run release v1.6.2-rc.7 of aa1381c5c (leak scan 0 hits). Install: run 440164910766943 on my-gcp, App inspire-c98-c104w74s, catalog amrali_wwi.
Install attempt 1 (run 440164910766943) FAILED: App compute still STARTING after 5 min (installer RuntimeError); compute is ACTIVE now. Attempt 2: run 43388823797327.
Fixture: schema amrali_wwi.c98_c104w74s_src with customers(100), orders(200), products(60), events(150), column comments.

REQ-076 BLOCKED not walked yet: needs a finished Discover run, then a document job (Excel)
REQ-079 BLOCKED not walked yet: needs an MVP build, then the tag query
REQ-091 BLOCKED not walked yet: needs a build with an App
REQ-092 BLOCKED not walked yet: needs a built MVP App

Created for D-33 cleanup: App inspire-c98-c104w74s, schema amrali_wwi.c98_c104w74s_src, workspace folder c98c104w74s, installer artifacts.


c104w74sr1: installer run 43388823797327 SUCCESS; App inspire-c98-c104w74s deployed (deployment SUCCEEDED, compute ACTIVE, URL https://inspire-c98-c104w74s-8259555029405006.gcp.databricksapps.com). Submitted the start walk (wizard to Discover launch) on schema amrali_wwi.c98_c104w74s_src: run 275667884472710, results folder /Workspace/Shared/inspire-ai/walks_c104w74sr1/c104w74sr1_20261219T011527Z. Source change: 0 lines added/removed (src, tests).
WAITING 275667884472710 my-gcp when it is TERMINATED: export the results folder, check the wizard was skipped and a Discover run started (read the session id from results.json), write WAITING <discover run id>; when Discover finishes, walk REQ-076, REQ-079, REQ-091, REQ-092 at 1440x900 and 1280x800, then D-33 cleanup of App inspire-c98-c104w74s, schema amrali_wwi.c98_c104w74s_src, folder c98c104w74s and the walks folder
