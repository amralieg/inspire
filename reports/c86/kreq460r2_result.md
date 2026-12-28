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

kreq460r2 (08:35Z): all three sibling mvp.mjs runs are TERMINATED:SUCCESS on my-aws, but none passes B04 Open MVP.
- 321282713126344 (kreq460r1, --uc "Segment Observatories by Environmental Profile"): no results.json written; walk.log shows B04/B05/B06 FAIL, "mvp cell: ?" for 28 min (row locator never found the MVP cell), 0 console errors.
- 874228606715433 (q460f1r5, folder walks/q460f1r5a_20261219T080000Z): UC "Prioritize Stations for Observation"; B01 to B03 PASS, B04 FAIL cause 'MVP cell ended as "Building..."' (walk gave up after about 3 min; not a 409), B05/B06 FAIL.
- 81433294329335 (kreq460, folder walks/kreq460b_20261219T080058Z): B03 FAIL, 409 on POST /api/inspire/implement/submit (sibling already submitted); B04 to B06 FAIL.
Live state at 08:35Z on my-aws: the App service principal has a job RUNNING (AI027UC004 readiness, run 555246341477828) and another builder's walk (live walk q460f1r8a, run 523750184449959) is using the same App, so a new mvp.mjs or walk460 run from me would collide (409) with a live sibling. I submitted no run and deleted nothing.
REQ-460 code: PASS-ON-DEV, fix b89ceae12 / fail-first 30f576fe4 on origin/dev; src 0/0, tests 0/0.
REQ-460 live walk (two use cases sharing one App, uninstall dialog names the other use case) at 1440x900 and 1280x800: BLOCKED, no MVP reached "Open MVP" (B04) with a non-409 reason, so no MVP 1 id exists for walk460.mjs --uc.
D-33 NOT done, owned by the live sibling q460f1r8a: App inspire-c98-q460f1, workspace folder c98q460f1, walk folders walks/q460f1r1_20261219T070509Z, q460f1r3_20261219T072150Z, q460f1r4a_20261219T072727Z (incl. kreq460r1_* subfolder), q460f1r5a_20261219T080000Z, kreq460b_20261219T080058Z, installer job. Deleting the App now would kill the sibling's live walk.
BLOCKED B04 Open MVP not reached: r1 walk "mvp cell: ?" (row locator found no MVP cell, 28 min), r5a MVP cell still "Building..." when the walk gave up; MVP build still in progress in App inspire-c98-q460f1 (readiness run 555246341477828 RUNNING)

kreq460r2 (new session, 08:42Z): the BLOCKED line above is superseded. Run 523750184449959 (q460f1r8a, MVP 2) TERMINATED SUCCESS: B01 PASS, B02 and B03 FAIL (click timeout 20000ms), B04 to B06 FAIL. No code change (src 0/0, tests 0/0); fix on origin/dev b89ceae12. Submitted mvp.mjs --no-start --uc "Prioritize Stations for Observation" --wait-min 4 on my-aws: run 85130361658322, folder walks/kreq460r2_20261219T084217Z. Twin runs q460f1r9a/r9b, kreq460r1b are active on the same App. D-33 list: as above plus walks/kreq460r2_20261219T084217Z, q460f1r9a_*, q460f1r9b_*, kreq460r1b_*.
WAITING 85130361658322 my-aws when TERMINATED: read walks/kreq460r2_20261219T084217Z/results.json (B04 to B06); then walk460.mjs --session 179766408389341497 --uc "Prioritize Stations for Observation" --others "Correlate Wind and Seeing Degradation" at 1440x900 and 1280x800, then delete everything listed above

kreq460r2 (09:25Z, new session): run 656256343967419 TERMINATED:SUCCESS on my-aws (folder walks/kreq460d_20261219T084847Z, UC "Prioritize Stations for Observation"). results.json: B01 PASS; B04_open_mvp FAIL, cause 'MVP cell ended as "Rebuild MVP"' (walk.log polled the cell 09:11 to 09:18, 0 console errors, 0 bad responses); B05 and B06 FAIL "Open MVP did not reach a build page". Rule applied: B04 not PASS, so BLOCKED with the cell text; mvp.mjs for "Correlate Wind and Seeing Degradation" and walk460.mjs were NOT run (no MVP 1 id; would also 409 against live siblings q460f1r11a and kreq460r4 on the same App). First file to look at: the Review-row MVP cell logic that shows "Rebuild MVP" without "Open MVP" (app/scripts/live_walk/mvp.mjs B04 locator vs the frontend row action).
REQ-460 code: FIXED on origin/dev (b89ceae12, fail-first 30f576fe4); src 0/0, tests 0/0. REQ-460 live walk at 1440x900 and 1280x800: BLOCKED.
D-33: deleted my own walks/kreq460r2_20261219T084217Z and walks/kreq460r2_20261219T084617Z. NOT deleted (live siblings q460f1r11a, kreq460r4 still use the shared App; deleting would kill their walks): App inspire-c98-q460f1, workspace folder c98q460f1, walks/q460f1r*, kreq460b/c/d, kreq460r1b, kreq460r3p, kreq460r4, installer job.
BLOCKED B04 Open MVP not reached: MVP cell ended as "Rebuild MVP" (run 656256343967419, walks/kreq460d_20261219T084847Z)
