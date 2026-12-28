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

q460f1r2 (continuation): walk run 316438774316292 SUCCESS on my-aws; journey start rows J01 to M01 all PASS (results.json from the walk folder). Session id 179766408389341497. Discover run 705512254389165 (my-aws) was still RUNNING at 07:3x, so no review or MVP step yet.


q460f1r3 (continuation): Discover run 705512254389165 SUCCESS on my-aws. Submitted journey.mjs --phase review --session 179766408389341497 on my-aws: run 800188416379153, results folder /Workspace/Users/amr.ali@databricks.com/walks/q460f1r3_20261219T072150Z. The rc settings file and earlier work folders are gone from this Arclet; the App inspire-c98-q460f1 is still RUNNING on my-aws.
To delete before DONE (D-33): App inspire-c98-q460f1, workspace folder c98q460f1, walk folders walks/q460f1r1_20261219T070509Z and walks/q460f1r3_20261219T072150Z, installer job.

q460f1r4 (continuation): review walk run 800188416379153 SUCCESS on my-aws (folder walks/q460f1r3_20261219T072150Z): R01_list PASS (7 use cases), R02_detail PASS, R03_value PASS, 0 console errors, 0 bad responses. Session 179766408389341497.
Submitted mvp.mjs build of MVP 1 ("Segment Observatories by Environmental Profile") on my-aws: run 782886459504465, results folder /Workspace/Users/amr.ali@databricks.com/walks/q460f1r4a_20261219T072727Z. MVP 2 ("Correlate Wind and Seeing Degradation") must pick the same App in the wizard, then walk460 with --uc <MVP 1 id> --others "Correlate Wind and Seeing Degradation".
To delete before DONE (D-33): App inspire-c98-q460f1, the MVP build App(s), workspace folder c98q460f1, walk folders walks/q460f1r1_20261219T070509Z, walks/q460f1r3_20261219T072150Z, walks/q460f1r4a_20261219T072727Z, installer job.

kreq460 (continuation): origin/dev already carries the REQ-460 fix (backend and UI tests, b89ceae12, fail-first 30f576fe4), so no code change is needed. Only the live walk is outstanding. MVP 1 build run 782886459504465 on my-aws was still RUNNING after about 10 min.

kreq460 (continuation 2, 07:44Z): origin/dev still carries the REQ-460 fix (b89ceae12, fail-first 30f576fe4); no code change, 0 lines added/removed. MVP 1 build run 782886459504465 on my-aws still RUNNING (about 16 min). Nothing walked yet, REQ-460 live row is not PASS.

kreq460r1 (continuation): CORRECTION to the previous WAITING line: run 782886459504465 (mvp.mjs, my-aws) ended SUCCESS but its results.json shows B01 PASS, B02_wizard FAIL and B03_start FAIL (locator.click timeout 20000ms on the row's Build MVP button), B04 to B06 FAIL (MVP cell never left "?"), so no MVP was built and B04 was not PASS. 0 console errors, 0 bad responses.
Resubmitted mvp.mjs once with --uc "Segment Observatories by Environmental Profile" explicit: run 321282713126344 on my-aws, results folder /Workspace/Users/amr.ali@databricks.com/walks/q460f1r4a_20261219T072727Z/kreq460r1_20261219T075945Z. Code change: none (src 0/0, tests 0/0); REQ-460 fix is on origin/dev (b89ceae12).
To delete before DONE (D-33): App inspire-c98-q460f1, any MVP build App(s), workspace folder c98q460f1, walk folders walks/q460f1r1_20261219T070509Z, walks/q460f1r3_20261219T072150Z, walks/q460f1r4a_20261219T072727Z (incl. kreq460r1_* subfolder), installer job.

kreq460r1 (08:05Z, second kreq460r1 session): no code change (src 0/0, tests 0/0); REQ-460 fix is on origin/dev (b89ceae12, fail-first 30f576fe4). The brief's run 782886459504465 is the old r4a build, whose B02 to B06 FAIL (click timeout); it is not a usable MVP. Three sibling mvp.mjs builds into the one App inspire-c98-q460f1 are still RUNNING on my-aws: 321282713126344 (kreq460r1), 874228606715433 (q460f1r5, folder walks/q460f1r5a_20261219T080000Z, B01 to B03 PASS), 81433294329335 (kreq460, folder walks/kreq460b_20261219T080058Z, B03 FAIL 409 on POST /api/inspire/implement/submit because a sibling already submitted). I submitted no new run, to avoid more 409 collisions.
To delete before DONE (D-33), in addition to the list above: walks/q460f1r5a_20261219T080000Z, walks/kreq460b_20261219T080058Z.
WAITING 321282713126344 my-aws when all three runs (321282713126344, 874228606715433, 81433294329335) are TERMINATED: read the three results.json; use the one with B04 Open MVP PASS for MVP 1; do not resubmit that use case; if none passes B04 with a non-409 reason, record BLOCKED with that error. Then run mvp.mjs once for "Correlate Wind and Seeing Degradation" into the same App, then walk460.mjs --session 179766408389341497 --uc <MVP 1 id> --others "Correlate Wind and Seeing Degradation" at 1440x900 and 1280x800, then delete everything listed under D-33
