# wb02 live-walk proof (dev cbd61fded)
Build: dry-run v1.6.2-rc.7 of origin/dev cbd61fded. Scratch App inspire-c98-wb02 on my-uae, catalog inspire_01 (my-aws refused the create: "Workspace has reached the maximum limit of 100 apps", installer run 447935159580272; my-gcp is at 100 too).
Installer run 402044755433240 on my-uae submitted 13:21Z. Walks not started: they need the installed App.
Created (D-33, to delete after the walk): App inspire-c98-wb02, workspace folder c98wb02, schema(s) in inspire_01 made by the installer.
REQ-460 PENDING walk460.mjs needs a built MVP that shares its App (two MVP builds)
REQ-546 PENDING walkwkui546.mjs, no args
REQ-AUD-03 PENDING walkaud03.mjs needs a session and an unreadable table
REQ-E2E-01 PENDING full chain Discover to MVP run
REQ-048 PENDING not walkable per builder (30M-row scheduled run, D-NO30M); needs a decision
REQ-070 PENDING dev CI on GitHub is pending/cancelled for the dev head; serverless node suites on hold (REQ-1471)
Continuation wb02r1: installer run 402044755433240 SUCCESS; App https://inspire-c98-wb02-3642885996758754.14.azure.databricksapps.com (SP client id in the App record). Walk base /Workspace/Users/amr.ali@databricks.com/walks_wb02r1.
REQ-546 walk submitted: run 948834666841674 results /Workspace/Users/amr.ali@databricks.com/walks_wb02r1/w546_20261219T133238Z
WAITING 948834666841674 my-uae export the results folder (databricks workspace export-dir), record REQ-546 PASS/FAIL, then submit walkaud03.mjs and walk460.mjs (need a session / built MVP), REQ-048 and REQ-070 per notes; D-33 delete App inspire-c98-wb02, folder c98wb02, schemas, walk folders at the end
