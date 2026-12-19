# yreq648 result (REQ-648, Medium feature)
Step 1: origin/dev 327664c63 satisfies Review and start (select/deselect all, none blocked, Waits) and Runs Active/Deferred tabs (3ded0b2b7, 10ead13af, a25e3d0d9). The Next best run line was still dropped when a plan has no benefit text (live FAIL in q648r1 and q648r2); that fix never reached dev.
Step 2: fix carried from q648r2 (RunsPage.jsx: line shows whenever a next run exists, benefit appended when present). Closing grep: git grep -n "nextBest" app/frontend/src shows the one site, RunsPage.jsx. Test: w75Runs648.ui.test.mjs extended with a reason-less plan; BEFORE (dev RunsPage.jsx) 1 fail (TimeoutError waiting for the line), AFTER 2/2 pass with r8RunsQueue. noCompanyNames 11/11, notebook cmp and bundle clean, frontend build ok. Node suites to be proven on GitHub CI (serverless node hold).
Lines: src +2 -2, tests +8 -0 (walk script +25).
Fix commit on branch: 3033ea863 (cherry-picked from q648r2 8dd7c0df2 plus walk rows 9798e87af); GitHub CI run for this branch to be cited by the coordinator.
REQ-648 FIXED scratch/c98_yreq648 3033ea863 fail-first w75Runs648 (before: TimeoutError, after: pass); live walk pending
Install: dry-run build v1.6.2-rc.8 from de8b4356a (branch head, includes 3033ea863); installer run 575604480481557 on my-gcp; scratch App inspire-c98-yreq648; catalog c98_wk8_data; workspace folder /Users/amr.ali@databricks.com/c98yreq648 (rc settings ~/rcset_yreq648.json, venv /home/amr.ali/c98w/yreq648/it/venv). To delete at the end (D-33): the App, the folder, the walk jobs.
Not worked on: the live walk itself (journey.mjs --req648 at 1440x900 and 1280x800, served-hash check, screenshots).
Continuation yreq648r1: installer run 575604480481557 SUCCESS on my-gcp; App inspire-c98-yreq648 RUNNING, no job of its service principal active; walk submitted (journey.mjs yreq648 -- --req648), results folder /Workspace/Users/amr.ali@databricks.com/c98yreq648/yreq648_20261219T082237Z.
Not worked on: the PASS/FAIL rows (walk still running); D-33 cleanup (App inspire-c98-yreq648, folder /Workspace/Users/amr.ali@databricks.com/c98yreq648, walk run) after the walk.
Continuation yreq648r2: run 133676842797666 FAILED at W03_data on both tasks: "--tables needs at least 2 tables that are readable; got 0". Cause: the r1 walk was submitted without --tables (journey.mjs requires it for the start phase). Walk-submit error, not a product fault; no source change, no new test.
Fix (environment): scratch schema amrali_wwi.c98_yreq648_src (4 CTAS copies of neutral fixture tables), USE_SCHEMA+SELECT to the walk SP and the App SP; also USE_CATALOG on amrali_wwi to the App SP. Dropped in D-33 cleanup.
Resubmitted: first resubmit failed locally (submit_walk --app needs the App URL, not the name; no run created). Walk run 898561296006713 on my-gcp (journey.mjs --req648 --phase start --tables the 4 fixture tables); results folder /Workspace/Users/amr.ali@databricks.com/c98yreq648/yreq648_20261219T083250Z.
Not worked on: PASS/FAIL rows (walk running); D-33 cleanup (App inspire-c98-yreq648, folder c98yreq648, schema amrali_wwi.c98_yreq648_src, walk jobs).
Continuation yreq648r3: walk run 898561296006713 SUCCESS on my-gcp; App https://inspire-c98-yreq648-8259555029405006.gcp.databricksapps.com, served assets index-CEX6UTJk.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css; viewport desktop = 1440x900; results folder /Workspace/Users/amr.ali@databricks.com/c98yreq648/yreq648_20261219T083250Z.
J01_home PASS 1440x900 home loaded, 0 console errors, 0 4xx/5xx, shot J01_home_desktop_light.png
J02_getstarted PASS 1440x900 clicked Get Started -> /#/start, 0 errors, shot J02_getstarted_desktop_light.png
W01_start..W07_domains PASS 1440x900 wizard Start, Path, Data (Let me choose, 4 tables), Classify, Links, Filters, Domains, 0 errors, one shot each (W0n_*_desktop_light.png)
W08_review PASS 1440x900 REQ-648 review: total 4, all 4 ticked by default, none-ticked 0 with Start disabled and blocked text shown, Select all restores 4, 3 runs say Waits, 1 run now; shot W08_review_desktop_light.png
W09_launch PASS 1440x900 clicked Start, session 1797669385264247372, run 981732138719122, shot W09_launch_desktop_light.png
R648_runs PASS 1440x900 Runs page tabs "Active (1)" and "Deferred (3)", 3 deferred rows, line "Next best run: Event." shown (the fix 3033ea863: plan without benefit text), 0 errors, shot R648_runs_desktop_light.png
M01_monitor PASS 1440x900 monitor of launched run, 0 errors, shot M01_monitor_desktop_light.png
Not worked on: 1280x800 (laptop viewport) walk; D-33 cleanup.
Laptop (1280x800) walk submitted: run 85539074873073 on my-gcp (journey.mjs --req648 --phase start --vp laptop, same 4 fixture tables); results folder /Workspace/Users/amr.ali@databricks.com/c98yreq648/yreq648r3_20261219T084315Z.
Not worked on: 1280x800 PASS/FAIL rows (walk running); D-33 cleanup (App inspire-c98-yreq648, folder c98yreq648, schema amrali_wwi.c98_yreq648_src, walk jobs).
Continuation yreq648r4: laptop walk run 85539074873073 TERMINATED:SUCCESS on my-gcp (App assets index-CEX6UTJk.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css, same as the 1440x900 walk); results folder yreq648r3_20261219T084315Z.
J01_home PASS 1280x800 home loaded, 0 console errors, 0 4xx/5xx, shot J01_home_laptop_light.png
J02_getstarted PASS 1280x800 clicked Get Started -> /#/start, 0 errors, shot J02_getstarted_laptop_light.png
W01_start..W07_domains PASS 1280x800 wizard Start, Path, Data (4 tables), Classify, Links, Filters, Domains, 0 errors, one shot each (W0n_*_laptop_light.png)
W08_review PASS 1280x800 REQ-648 review: total 4, all 4 ticked by default, none-ticked 0 with Start disabled and blocked text, Select all restores 4, 3 runs Waits, 1 run now; shot W08_review_laptop_light.png
W09_launch PASS 1280x800 clicked Start, run 1078355742737855, shot W09_launch_laptop_light.png
R648_runs PASS 1280x800 Runs page tabs "Active (1)" and "Deferred (3)", 3 deferred rows, line "Next best run: Event." shown (fix 3033ea863), 0 errors, shot R648_runs_laptop_light.png
M01_monitor PASS 1280x800 monitor of launched run, 0 errors, shot M01_monitor_laptop_light.png
REQ-648 PASS scratch/c98_yreq648r4 3033ea863 live walk 13/13 rows PASS at 1440x900 (run 898561296006713) and 1280x800 (run 85539074873073) on my-gcp; GitHub CI for the node suites to be cited by the coordinator (serverless node hold).
D-33 cleanup: both walk-launched Discover runs (981732138719122, 1078355742737855) cancelled; App inspire-c98-yreq648 delete issued (state DELETING); workspace folder c98yreq648 deleted; schema amrali_wwi.c98_yreq648_src deleted (verified not found). Walk jobs were one-time submit runs. Skipped: none.
Not worked on: nothing open for REQ-648.
Continuation yreq648r5: verified yreq648r4 already read walk run 85539074873073 (SUCCESS) and cleaned up. Re-checked now: workspace folder c98yreq648 not found, App inspire-c98-yreq648 not found, schema amrali_wwi.c98_yreq648_src not found, run 85539074873073 TERMINATED:SUCCESS. No source change, no new run.
DONE 0a5ec5ff6
