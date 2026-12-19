# c104w91 (REQ-512b, REQ-512d, REQ-512f)
Code check on origin/dev aa1381c5c (no code change needed; earlier builders' findings re-verified against dev):
- REQ-512b: wording superseded by 512c/512d/512e (boxes right of name, A6 buttons beside name). Surviving parts on dev: pencil rename (UseCaseNameEditor.jsx, UseCaseRow.jsx), run total value (data-run-total-value, RunHeader.jsx). Test c43ReviewRowLayout.ui.test.mjs.
- REQ-512d: dev 55e7791a5, test c47ReviewLayout.ui.test.mjs (no Build next on Review).
- REQ-512f: dev c87e125c4, a15f63c7a, ba3b2c3f8, 2a5410706 (Docs column sorts docs-made rows first), tests c38d02Results/c28Dialog.
Walk scripts added: walk512b.mjs, walk512d.mjs, walk512f.mjs (commit 682fd134d, src 0 / tests +~70 lines, removed 0).
Fixture: schema amrali_wwi.c98_c104w91_src with customers(120), products(60), orders(200), events(180), column comments, on my-gcp.
Build: dry-run v1.6.2-rc.9 from aa1381c5c (leak scan 0 hits). Installer run 179022145692947 on my-gcp, App inspire-c98-c104w91, workspace folder c98c104w91.
Continuation c104w91r1: installer run 179022145692947 SUCCESS on my-gcp; App inspire-c98-c104w91 RUNNING at https://inspire-c98-c104w91-8259555029405006.gcp.databricksapps.com (SP 41e200b9-1c0b-4c1b-b57f-e36cb0f37132).
Submitted: journey start walk run 26181074599218 (results /Workspace/Users/amr.ali@databricks.com/c98c104w91r1walks/c104w91r1_20261219T010456Z); setup-skipped probe run 408036565294122 (results .../setupskip_20261219T010550Z).
WAITING 26181074599218,408036565294122 my-gcp when both end: export results.json and shots of both result folders (databricks workspace export-dir), record SETUP-SKIP row from the probe and the Discover session id from the journey, wait for that Discover run to finish, then submit walk512b.mjs, walk512d.mjs, walk512f.mjs (--session <id>, base /Workspace/Users/amr.ali@databricks.com/c98c104w91r1walks, 1440x900 and 1280x800), record rows, then D-33 cleanup (App inspire-c98-c104w91, installer job, folder c98c104w91, schema amrali_wwi.c98_c104w91_src, walk jobs)
