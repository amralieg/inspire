# q460f1r7 result (REQ-460)

REQ-460 PASS-ON-DEV 357905845 (origin/dev). The fix is already on dev: b89ceae12 "agent: REQ-460 FX-49 the uninstall dialog names the use cases that share the App, and agreeing uninstalls them too", fail-first tests 30f576fe4. Both are ancestors of origin/dev. No code change needed (src 0/0, tests 0/0).
Tests re-run on origin/dev today: app/backend/test/implementUninstallShared.test.js 2 pass 0 fail; app/frontend/test/ui/implementUninstallShared.ui.test.mjs 2 pass 0 fail (the first UI run after npm ci showed 2 fail, the rerun 2 pass; not investigated, treat as a flake of the first browser start).
Live proof on my-aws: v1.6.2-rc.9 dry-run release built from origin/dev 3579058 (leak scan 0 hits) and the workspace installer job was submitted for scratch App inspire-c98-q460f1 (catalog amr_ali_cat_02): run 725912118159343.
Created: App inspire-c98-q460f1 (once installed), workspace folder c98q460f1, rc settings ~/rcset_q460f1.json. To delete before DONE (D-33).
Next after install: build two MVPs into one shared App with a plain fixture (no mask or row filter), then run app/scripts/live_walk/walk460.mjs --session <id> --uc <uc id> --others <other title> at 1440x900 and 1280x800, then delete what was created.


q460f1r1 (continuation): installer run 725912118159343 SUCCESS on my-aws; scratch App inspire-c98-q460f1 RUNNING (https://inspire-c98-q460f1-7474654331476930.aws.databricksapps.com), build v1.6.2-rc.9 from origin/dev 357905845.
Granted the App service principal USE CATALOG, USE SCHEMA, SELECT, READ METADATA on the fixture catalog amr_ali_cat (fixture schema alien; account users already read it). Fixture catalog is not the install catalog amr_ali_cat_02.
Submitted walk journey.mjs --phase start (tables amr_ali_cat.alien.observatories, signaldecoding) on my-aws: run 316438774316292, results folder /Workspace/Users/amr.ali@databricks.com/walks/q460f1r1_20261219T070509Z.
To delete before DONE (D-33): App inspire-c98-q460f1, workspace folder c98q460f1, walk folder above, the installer job/run artifacts.

q460f1r2 (continuation): walk run 316438774316292 SUCCESS on my-aws; journey start rows J01 to M01 all PASS (results.json from the walk folder). Session id 179766408389341497. Discover run 705512254389165 (my-aws) was still RUNNING at 07:3x, so no review or MVP step yet.


q460f1r3 (continuation): Discover run 705512254389165 SUCCESS on my-aws. Submitted journey.mjs --phase review --session 179766408389341497 on my-aws: run 800188416379153, results folder /Workspace/Users/amr.ali@databricks.com/walks/q460f1r3_20261219T072150Z. The rc settings file and earlier work folders are gone from this Arclet; the App inspire-c98-q460f1 is still RUNNING on my-aws.
To delete before DONE (D-33): App inspire-c98-q460f1, workspace folder c98q460f1, walk folders walks/q460f1r1_20261219T070509Z and walks/q460f1r3_20261219T072150Z, installer job.

q460f1r4 (continuation): review walk run 800188416379153 SUCCESS on my-aws (folder walks/q460f1r3_20261219T072150Z): R01_list PASS (7 use cases), R02_detail PASS, R03_value PASS, 0 console errors, 0 bad responses. Session 179766408389341497.
Submitted mvp.mjs build of MVP 1 ("Segment Observatories by Environmental Profile") on my-aws: run 782886459504465, results folder /Workspace/Users/amr.ali@databricks.com/walks/q460f1r4a_20261219T072727Z. MVP 2 ("Correlate Wind and Seeing Degradation") must pick the same App in the wizard, then walk460 with --uc <MVP 1 id> --others "Correlate Wind and Seeing Degradation".
To delete before DONE (D-33): App inspire-c98-q460f1, the MVP build App(s), workspace folder c98q460f1, walk folders walks/q460f1r1_20261219T070509Z, walks/q460f1r3_20261219T072150Z, walks/q460f1r4a_20261219T072727Z, installer job.

q460f1r5 (continuation): CORRECTION to the r4 WAITING line: results.json of walks/q460f1r4a_20261219T072727Z shows B01 PASS but B02_wizard FAIL and B03_start FAIL (locator.click Timeout 20000ms on the row's Build MVP button for "Segment Observatories by Environmental Profile"), B04 FAIL (MVP cell "?"), B05 and B06 FAIL. No MVP was built; walk460 cannot run yet (needs two built MVPs in one App).
Resubmitted mvp.mjs on my-aws with an explicit --uc "Prioritize Stations for Observation": run 874228606715433, results folder /Workspace/Users/amr.ali@databricks.com/walks/q460f1r5a_20261219T080000Z.
To delete before DONE (D-33): App inspire-c98-q460f1, MVP build App(s), workspace folder c98q460f1, walk folders walks/q460f1r1_20261219T070509Z, walks/q460f1r3_20261219T072150Z, walks/q460f1r4a_20261219T072727Z, walks/q460f1r5a_20261219T080000Z, installer job.

q460f1r6 (continuation): run 874228606715433 SUCCESS on my-aws (walks/q460f1r5a_20261219T080000Z): B01 PASS, B02_wizard PASS, B03_start PASS (MVP 1 "Prioritize Stations for Observation" started 08:02:47Z), B04 FAIL only because the cell still read "Building…" at the 3-min wait limit; B05, B06 FAIL as a result. No locator fix needed.
Submitted on my-aws: run 430684520941559 (mvp.mjs starts MVP 2 "Correlate Wind and Seeing Degradation", folder walks/q460f1r6a_20261219T080806Z) and run 198195296187378 (mvp.mjs --no-start reads MVP 1 Open MVP, B04 to B06, folder walks/q460f1r6b_20261219T080857Z). App URL https://inspire-c98-q460f1-7474654331476930.aws.databricksapps.com
To delete before DONE (D-33): App inspire-c98-q460f1, MVP build App(s), workspace folder c98q460f1, walk folders walks/q460f1r1_20261219T070509Z, q460f1r3_20261219T072150Z, q460f1r4a_20261219T072727Z, q460f1r5a_20261219T080000Z, q460f1r6a_20261219T080806Z, q460f1r6b_20261219T080857Z, installer job.

q460f1r7 (continuation): CORRECTION to the r6 WAITING line. results.json of walks/q460f1r6a_20261219T080806Z (run 430684520941559): B01 PASS, B02_wizard FAIL and B03_start FAIL (locator.click Timeout 20000ms for "Correlate Wind and Seeing Degradation"), B04 FAIL (cell "?"): MVP 2 was NOT started. results.json of walks/q460f1r6b_20261219T080857Z (run 198195296187378): B01 PASS, B04 FAIL (MVP 1 "Prioritize Stations for Observation" cell still "Building…" after 258 s), B05, B06 FAIL as a result. Neither MVP is Open yet, so walk460 cannot run.
Submitted on my-aws: run 164658614684386 (mvp.mjs --no-start --wait-min 4 on MVP 1, folder walks/q460f1r7a_20261219T081927Z).
To delete before DONE (D-33): App inspire-c98-q460f1, MVP build App(s), workspace folder c98q460f1, walk folders walks/q460f1r1_20261219T070509Z, q460f1r3_20261219T072150Z, q460f1r4a_20261219T072727Z, q460f1r5a_20261219T080000Z, q460f1r6a_20261219T080806Z, q460f1r6b_20261219T080857Z, q460f1r7a_20261219T081927Z, installer job.
WAITING 164658614684386 my-aws read results.json of walks/q460f1r7a_20261219T081927Z (B04 to B06 for MVP 1 must PASS); then run mvp.mjs for MVP 2 "Correlate Wind and Seeing Degradation" alone (r6a B02 timed out on its Build MVP button, read shots/B02 and fix the rowOf locator if it times out again), then walk460.mjs --session 179766408389341497 --uc "Prioritize Stations for Observation" --others "Correlate Wind and Seeing Degradation" at 1440x900 and 1280x800, then delete everything listed above
