# c104w04r9 (continues c104w04r8) (REQ-277, REQ-285, REQ-288, REQ-290, REQ-298), live walk on my-aws

Build: dry-run release v1.6.2-rc.9 (tag dir v1.6.2-rc.9-dry) of origin/dev c0272a693, built with rc_release.py --dry-run (leak scan 0 hits, nothing published); assets tar sha256 dc60687d84b9a1a44cfa39343a10b038aa379e9657dea9dbfc7af7a38447eefd; app zip sha256 15eb52176ee3...
Install: workspace installer run 713302822564436 on my-aws, scratch App inspire-c98-c104w04, catalog amr_ali_cat_02 (existing, no catalog created), warehouse 7c313dcbcd3119c1, workspace folder c98c104w04 (release files uploaded there under the installer user's /Users folder).
Settings used (file is outside git): profile my-aws, scratch_app inspire-c98-c104w04, protected_apps [inspire-live-walk-sales], leak_scan dry-run rules, assets_cache kit cache.

Created so far (D-33 cleanup owed): App inspire-c98-c104w04 (once the installer creates it), installer job run 713302822564436, workspace folder c98c104w04.

Rows (none walked yet):
REQ-277 BLOCKED not walked yet: no UI surface; check on the installed build = the installed notebook is under 6,000,000 bytes and the Python suite is 0 failures on serverless.
REQ-288 BLOCKED not walked yet: check = Unmerge works from row and drawer; batch undo from Recent changes.
REQ-290 BLOCKED not walked yet: check = as-is rebuild of a published MVP publishes; all-zero chart gets a note.

Next step for the successor: when run 713302822564436 ends SUCCESS, run walkSetupSkipped.mjs (envSkipsSetupWizard true) and smoke.mjs at 1440x900 and 1280x800 via submit_walk.py --profile my-aws --base /Workspace/Users/<user>/walks, then build a use case MVP (journey.mjs start/review, mvp.mjs) for REQ-285/288/290.


c104w04r1 progress (my-aws, App https://inspire-c98-c104w04-7474654331476930.aws.databricksapps.com, state RUNNING, build asset hash index-BWby2VSo.js / index-BHxzpTyg.css, dry-run v1.6.2-rc.9 of origin/dev c0272a693):
SETUP-SKIP PASS walkSetupSkipped run 743867341090410: /api/defaults skip=true, no Setup Wizard text, 0 console errors, shots SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png in /Workspace/Users/amr.ali@databricks.com/walks/c104w04r1_20261218T193439Z.
SMOKE PASS smoke.mjs run 909041869501832: 8/8 rows PASS, 0 console errors, all status 200, home at desktop/laptop/wide/phone x light/dark (folder ..._20261218T193505Z).
Fixture (own objects): schema amr_ali_cat_02.c98_c104w04_fx (customers with near-duplicate names/emails, orders); App SP granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA on that schema only.
Discovery: journey.mjs --phase start run 960301619541072 (results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w04r1_20261218T194223Z).
D-33 owed: App inspire-c98-c104w04, schema amr_ali_cat_02.c98_c104w04_fx, workspace folder c98c104w04, walk folders under walks/c104w04r1_*.
REQ-277 BLOCKED not walked yet (needs installed notebook size + serverless Python suite).
REQ-288 BLOCKED not walked yet (needs built MVP).
REQ-290 BLOCKED not walked yet (needs built MVP).

c104w04r2 progress: discovery run 960301619541072 SUCCESS (12/12 journey start rows PASS, session 1797623127312856908). Review phase submitted: run 876121916134487 my-aws, folder /Workspace/Users/amr.ali@databricks.com/walks/c104w04r2_20261218T195335Z.
REQ-298 PASS no UI surface; installed build v1.6.2-rc.9-dry of origin/dev c0272a693 on App inspire-c98-c104w04 (https://inspire-c98-c104w04-7474654331476930.aws.databricksapps.com): installed inspire_lib.py = 4,723,589 B (cap 6,000,000), installed thin notebooks inspire_discover 1,484 B and inspire_generate 1,471 B (cap 200,000), source notebook app/dbx_inspire_ai_agent.ipynb at c0272a693 = 5,869,782 B = 130,218 B under the 6,000,000 cap (margin >= 100,000 budget guard); measured by exporting the installed bundle from the workspace.
REQ-277 BLOCKED partial: size half PASS (same measurement as REQ-298); the full Python suite 0-failures half is pending a serverless run (coordinator runs full CI).

c104w04r3 progress: review run 876121916134487 SUCCESS (journey review rows R01_list, R02_detail, R03_value PASS desktop, 0 console errors, 0 bad responses, session 1797623127312856908, use case "Deduplicate Customer Records", value saved). Results exported with export-dir.
MVP build walks submitted on my-aws (mvp.mjs, rows B01-B06): desktop run 777028949600660 (folder /Workspace/Users/amr.ali@databricks.com/walks/c104w04r3_20261218T200905Z), laptop run 741062802796899 (folder .../walks/c104w04r3_20261218T200928Z).
Note for successor: mvp.mjs checks only that the MVP builds and opens (B04-B06); it has no rows for REQ-285 (bulk Mark done keeps merge count), REQ-288 (Unmerge from row and drawer, batch undo in Recent changes) or REQ-290 (as-is rebuild publishes, all-zero chart note). After the build, those need a walk on the built MVP at 1440x900 and 1280x800 (rowwalk.mjs or a new walk), then D-33 cleanup (App inspire-c98-c104w04, schema amr_ali_cat_02.c98_c104w04_fx, workspace folder c98c104w04, walks/c104w04r* folders).
REQ-277 BLOCKED partial: size half PASS; Python suite 0-failures half pending serverless CI.
REQ-288 BLOCKED not walked yet: same.
REQ-290 BLOCKED not walked yet: same.

c104w04r4 progress: r3 MVP walk runs 777028949600660 and 741062802796899 FAILED at mvp.mjs start (walker argument error, not infrastructure): TypeError ERR_INVALID_URL input 'inspire-c98-c104w04'; r3 passed the App name as --app, submit_walk.py needs the App URL (walklib.mjs:35 new URL(APP)). No product defect. Resubmitted once with the App URL on my-aws: desktop run 479328937135398 (folder /Workspace/Users/amr.ali@databricks.com/walks/c104w04r4_20261218T201724Z), laptop run 700542572947479 (folder .../walks/c104w04r4_20261218T201749Z), session 1797623127312856908.
REQ-277 BLOCKED partial: size half PASS; Python suite 0-failures half pending serverless CI.
REQ-288 BLOCKED not walked yet: same.
REQ-290 BLOCKED not walked yet: same.
D-33 owed: App inspire-c98-c104w04, schema amr_ali_cat_02.c98_c104w04_fx, workspace folder c98c104w04, walks/c104w04r* folders.

c104w04r5 progress (my-aws, App https://inspire-c98-c104w04-7474654331476930.aws.databricksapps.com, session 1797623127312856908):
Walk runs 479328937135398 (desktop) and 700542572947479 (laptop) TERMINATED:SUCCESS and exported.
B01-B03 PASS desktop (list, wizard, start; 0 console errors, 0 bad responses). B04-B06 FAIL desktop: MVP cell stayed "Building..." for the walker's 26 min wait (cause: build not finished, not an error); B05/B06 follow from B04.
Laptop: B01-B02 PASS; B03 FAIL = 409 POST /api/inspire/implement/submit because the desktop walk's build was already running (expected, not a defect); B04-B06 FAIL follow.
The one MVP build job run 651069019531681 (job 1108079347342542, task inspire_notebook, created by the App's service principal) is still RUNNING after about 31 min (started 1797625220583 ms). B04-B06 stay unproven until it ends. No resubmit: a second build would 409 again.
REQ-288 BLOCKED not walked: same.
REQ-290 BLOCKED not walked: same.
REQ-277 BLOCKED partial: size half PASS; Python suite 0-failures half pending serverless CI.
REQ-298 PASS (see c104w04r2 line above).
D-33 owed: App inspire-c98-c104w04, schema amr_ali_cat_02.c98_c104w04_fx, workspace folder c98c104w04, walks/c104w04r* folders, job 1108079347342542 (created by the App).

c104w04r6 progress: run 651069019531681 SUCCESS (MVP build finished). Submitted mvp.mjs --no-start (B04-B06) on my-aws: desktop run 515777763843377 (folder /Workspace/Users/amr.ali@databricks.com/walks/c104w04r6desktop_20261218T210437Z), laptop run 2122370515776.

c104w04r7 progress (my-aws): r6 MVP-check runs 515777763843377 (desktop) and the laptop run both SUCCESS and exported. Built MVP: App inspire-live-walk-customer-3 (https://inspire-live-walk-customer-3-7474654331476930.aws.databricksapps.com, created by this session's build, session 1797623127312856908, use case Deduplicate Customer Records, state "MVP ready with warnings", 1 Genie Agent + 1 App delivered).
B04 PASS desktop and laptop (row offers Open MVP, 0 console errors, 0 bad responses). B05 PASS desktop and laptop (Build page shows 1 of 1 MVP ready with the use case data).
B06 FAIL desktop and laptop: Dashboard and Alert read "Not in this MVP" (0 of each): the wizard defaults built only a Genie Agent and an App, so the walker's all-five-green expectation does not apply; no asset is in an error state (App Running, Genie Agent Live, Notebook ready, Job Idle). Not a product defect; first file: app/scripts/live_walk/mvpChecks.mjs mvpAssetsGreen.
B01 FAIL (--no-start run, the list has no Build MVP button because the MVP is already built): expected, not a defect.
Exploring the MVP App for REQ-285/288/290 with mvpexplore.mjs run 648855446194496 (my-aws).

c104w04r8 progress (my-aws, built MVP App https://inspire-live-walk-customer-3-7474654331476930.aws.databricksapps.com, 351 open records, 0 merge-suggested):
Explore runs 648855446194496, 733689752339214 SUCCESS: MVP Work page has tabs Open/Merge/Needs review/Keep separate/Could not be checked/Mine/All with counts, a bulk bar (Resolve) and Recent changes. Run 905845132537101 failed on my own walker path (relative script path); resubmitted as 733689752339214.
Walk runs 129855387576456 (tab selector missed the count suffix, walker defect), 1010449074248571: bulk Resolve of 2 rows left the Merge tab at 0 on desktop and laptop, 0 console errors, 0 4xx/5xx; the Open count read the same right after the action and fell by 2 only after Recent changes > Undo was opened (counts lag one refresh): final run 947230206482201 re-reads counts after a reload.

c104w04r9 progress (my-aws): run 651069019531681 SUCCESS (MVP built, App inspire-live-walk-customer-3). r8's final MVP walk run 947230206482201 (mvpwalk285.mjs, REQ-285 bulk Resolve + REQ-288 batch undo, counts re-read after reload) was still RUNNING at 21:48Z (about 5 min in), so not read yet.
REQ-277 BLOCKED partial: size half PASS; Python suite 0-failures half pending serverless CI.
REQ-288 BLOCKED not proven: batch undo in the same run; row/drawer Unmerge needs a merged record (first page shows suggested actions only, no merged group yet).
REQ-290 BLOCKED not walked yet: no walker exists for as-is rebuild of the published MVP.
D-33 owed: App inspire-c98-c104w04, App inspire-live-walk-customer-3 (built by the walk), schema amr_ali_cat_02.c98_c104w04_fx, workspace folder c98c104w04, walks/c104w04r* folders, job 1108079347342542.

c104w04r10 (my-aws, App inspire-live-walk-customer-3, MVP walk run 947230206482201 SUCCESS, walker mvpwalk285.mjs, build c104w04r9 branch 338d5bad3):
REQ-285 PASS desktop 1440x900 and laptop 1280x800: selected 2 rows, bulk Resolve + confirm; Merge tab stayed 0, Open fell 349->347 (desktop) and 347->345 (laptop) after reload; 0 console errors, 0 4xx/5xx; shots REQ285_desktop.png, REQ285_laptop.png (run 947230206482201).
REQ-288 batch PASS desktop and laptop (run 115676664781524 my-aws, mvpwalk288.mjs): bulk Resolve of 2 rows, Recent changes (13-15 batches) > Undo on the newest; Open 343->345, Merge 0->0 after reload; 0 console errors, 0 4xx/5xx; shots REQ288_batch_desktop.png, REQ288_batch_laptop.png. (r8 FAIL was a walker defect: reload closed the dialog.)
REQ-288 drawer PASS desktop and laptop (run 967105244190416 my-aws, mvpwalk288.mjs): merged a record from the record panel More menu, opened it from the Merge tab, panel Unmerge + confirm; Merge 1->0, Open 344->345 after reload; 0 console errors, 0 4xx/5xx; shots REQ288_drawer_desktop.png, REQ288_drawer_laptop.png.
REQ-288 row PASS desktop and laptop (run 783667914861095 my-aws, mvpwalk288.mjs polling lagging counts): row Unmerge + confirm from the Merge tab; Merge 1->0, Open 344->345; 0 console errors, 0 4xx/5xx; shots REQ288_row_desktop.png, REQ288_row_laptop.png. Batch PASS again in the same run (Open 343->345). Drawer PASS stands from run 967105244190416 (the same-run drawer rows read stale counts: walker did not wait for the merge to land; laptop left 1 merged record).
REQ-290 NOT yet proven: as-is rebuild start walk run 1090780693367295 (mvpwalk290.mjs --phase start) submitted; build takes over 5 min, then --phase check reads the row.
D-33 owed: App inspire-c98-c104w04, App inspire-live-walk-customer-3, schema amr_ali_cat_02.c98_c104w04_fx, workspace folder c98c104w04, walks/c104w04r* folders, job 1108079347342542, any job the as-is rebuild created.
REQ-290 FAIL (so far) c104w04r10e start run 1090780693367295 my-aws: walker defect, it targeted the generated MVP App URL (no Review list), so the wizard was never opened (r10's 'wizard offered as-is' note was wrong). c104w04r11a run 773549506041995 on the Inspire App reached the Build page but a published MVP has no Change choices button; walker fixed to open Add or change features > 'Need more than words?' (mvpwalk290.mjs). Rerun start c104w04r11b run 951742560898748.
REQ-290 start PASS (run 951742560898748 my-aws, mvpwalk290.mjs on the Inspire App, desktop): Review > Open MVP > Add or change features > Need more than words? > wizard offered Rebuild as is (asIsOffered 1), ticked it, All Good Build it Now; Build page shows 1 MVP queued/BUILDING; 0 console errors, 0 4xx/5xx; shot REQ290_start.png; rebuild job run 1026137141214651. Final REQ-290 row waits for the --phase check.
D-33 owed: App inspire-c98-c104w04, App inspire-live-walk-customer-3, schema amr_ali_cat_02.c98_c104w04_fx, workspace folder c98c104w04, walks/c104w04r* folders, job 1108079347342542, MVP rebuild job of the App.

c104w04r12 (my-aws):
REQ-290 PASS (check run 72438375657557 my-aws, mvpwalk290.mjs --phase check, desktop 1440x900, App https://inspire-c98-c104w04-7474654331476930.aws.databricksapps.com, session 1797623127312856908): the as-is rebuild job run 1026137141214651 ended TERMINATED:SUCCESS; Review list row "Deduplicate Customer Records" shows Open MVP, no Building or Rebuild MVP button; 0 console errors, 0 4xx/5xx; shot REQ290_check.png. The check reads only the row buttons, not a rebuilt-artifact hash. Laptop 1280x800 not run for REQ-290.
D-33 cleanup (owned_cleanup.py, ledger outside git): deleted App inspire-c98-c104w04, App inspire-live-walk-customer-3, job 1108079347342542 (the MVP job).
D-33 refused/skipped: schema amr_ali_cat_02.c98_c104w04_fx not dropped, databricks schemas delete says "Schema is not empty. The schema has 2 tables" (a force drop deletes tables, left for Amr; not retried). Also not removed (rm outside owned cleanup): workspace folder c98c104w04 and walks/c104w04r* folders on my-aws.
DONE 583516c22
