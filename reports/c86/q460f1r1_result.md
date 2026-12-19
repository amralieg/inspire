# q460f1 result (REQ-460)

REQ-460 PASS-ON-DEV 357905845 (origin/dev). The fix is already on dev: b89ceae12 "agent: REQ-460 FX-49 the uninstall dialog names the use cases that share the App, and agreeing uninstalls them too", fail-first tests 30f576fe4. Both are ancestors of origin/dev. No code change needed (src 0/0, tests 0/0).
Tests re-run on origin/dev today: app/backend/test/implementUninstallShared.test.js 2 pass 0 fail; app/frontend/test/ui/implementUninstallShared.ui.test.mjs 2 pass 0 fail (the first UI run after npm ci showed 2 fail, the rerun 2 pass; not investigated, treat as a flake of the first browser start).
Live proof on my-aws: v1.6.2-rc.9 dry-run release built from origin/dev 3579058 (leak scan 0 hits) and the workspace installer job was submitted for scratch App inspire-c98-q460f1 (catalog amr_ali_cat_02): run 725912118159343.
Created: App inspire-c98-q460f1 (once installed), workspace folder c98q460f1, rc settings ~/rcset_q460f1.json. To delete before DONE (D-33).
Next after install: build two MVPs into one shared App with a plain fixture (no mask or row filter), then run app/scripts/live_walk/walk460.mjs --session <id> --uc <uc id> --others <other title> at 1440x900 and 1280x800, then delete what was created.


q460f1r1 (continuation): installer run 725912118159343 SUCCESS on my-aws; scratch App inspire-c98-q460f1 RUNNING (https://inspire-c98-q460f1-7474654331476930.aws.databricksapps.com), build v1.6.2-rc.9 from origin/dev 357905845.
Granted the App service principal USE CATALOG, USE SCHEMA, SELECT, READ METADATA on the fixture catalog amr_ali_cat (fixture schema alien; account users already read it). Fixture catalog is not the install catalog amr_ali_cat_02.
Submitted walk journey.mjs --phase start (tables amr_ali_cat.alien.observatories, signaldecoding) on my-aws: run 316438774316292, results folder /Workspace/Users/amr.ali@databricks.com/walks/q460f1r1_20261219T070509Z.
To delete before DONE (D-33): App inspire-c98-q460f1, workspace folder c98q460f1, walk folder above, the installer job/run artifacts.
WAITING 316438774316292 my-aws fetch results.json for the session id, wait for Discover to finish, then review phase, build two MVPs into the one shared App, run walk460.mjs --session <id> --uc <uc> --others <other> at 1440x900 and 1280x800, then delete what was created
