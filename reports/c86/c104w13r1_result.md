# c104w13 result (REQ-785, REQ-786, REQ-791, REQ-070, REQ-0841)
Build: dry-run v1.6.2-rc.9 of origin/dev 17301a1fa, profile my-adp, scratch App inspire-c98-c104w13, installed once (installer run 70635778656042, submitted 19:46Z). Existing catalog amrali_semunity used; no catalog created.
WAITING 70635778656042 my-adp installer running; next: L01 install check, grants for the App service principal, then the walk
Continuation c104w13r1 (20:02Z): installer run 70635778656042 SUCCESS; App inspire-c98-c104w13 RUNNING on my-adp (deployment 01f1fb1c5c66107eaea4cf2e4356bc15). Grants done: App SP USE CATALOG on the fixture catalog (schema/catalog read grants already present), fixture schema vibe_dryrun_smoke_v2.c104w13_fx with 110 tables created by me (to drop in cleanup). Walk runs on my-adp, results under /Workspace/Users/amr.ali@databricks.com/walks/<name>_<ts>:
- setup-skipped check: run 52661281701159 (c104w13r1setup_20261218T195918Z)
- 36 tables (REQ-785 Classify pace, REQ-791 Links): desktop 876741536594585 (c104w13r1j36d_20261218T195946Z), laptop 1038720790794810 (c104w13r1j36l_20261218T200018Z)
- 110 tables (REQ-786 unsure excluded over 100): desktop 100905736675835 (c104w13r1j110d_20261218T200049Z), laptop 1090557141794249 (c104w13r1j110l_20261218T200124Z)
REQ-070 PENDING dev CI: head 522a48c5 run 50375925083 pending, previous runs cancelled; no green run to cite yet.
REQ-0841 PENDING: needs an MVP session (discovery run then Build MVP) on this install; not yet started.
WAITING 52661281701159,876741536594585,1038720790794810,100905736675835,1090557141794249 my-adp when all end: databricks workspace export-dir each results folder, read results.json (Setup row, W04_classify, W05_links rows: shots, console/4xx), record per-row PASS/FAIL with evidence; then REQ-070 via gh run list on dev head; REQ-0841 MVP check; then D-33 cleanup (schema vibe_dryrun_smoke_v2.c104w13_fx, App inspire-c98-c104w13 via owned_cleanup.py)
