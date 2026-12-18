# wmvp2 result (REQ-099, REQ-091)
Build: origin/dev afa25caf1 (agent v1.6.2), dry-run release v1.6.2-rc.9 installed via the workspace installer (run 596570336243541) into new scratch App inspire-c98-wmvp2 on my-gcp. Leak scan 0 hits. Assets folder reused from an earlier build of the same version (public host blocked).
Fixture: neutral schema with customers and orders tables (3000 orders), read granted to the App service principal and to users.
REQ-099 NOT-WALKED (needs a built MVP App).
REQ-091 NOT-WALKED (needs two builds, one without an App).
INSTALL PASS: first installer run 596570336243541 failed only on App compute still STARTING; resubmitted once ACTIVE, run 212683473519389 TERMINATED SUCCESS (App inspire-c98-wmvp2, https://inspire-c98-wmvp2-8259555029405006.gcp.databricksapps.com).
DISCOVER launched by walk run 830565630608861 (journey.mjs start, desktop, 12 rows J01..M01 PASS), session 1797594923071376133, Discover run 848354755870848, tables c98_data1410g.c98_wmvp2_fx.orders and customers. Walk results folder /Workspace/Users/amr.ali@databricks.com/c98wmvp2/walks/start_20261218T115321Z.
Next: when Discover ends, build MVP #1 (App, journey mvp.mjs --session 1797594923071376133 --uc <title>) and MVP #2 without the App asset (wizard 'I will build it myself' notebook mode or a build with the App blocked; confirm in the Build page), then walk REQ-099 on the built MVP App (MoneyRule, PlanVersions, ReviewSection, ScenariosMode Save show Saving...) and REQ-091 (tick Apps on the Build page) at 1440x900 and 1280x800.
Cleanup owed (D-33): App inspire-c98-wmvp2, workspace folder c98wmvp2, generated MVP Apps/jobs/dashboards/Genie spaces, schema c98_data1410g.c98_wmvp2_fx (list in it/created.txt).
REQ-099 NOT-WALKED (needs a built MVP App).
REQ-091 NOT-WALKED (needs two builds, one without an App).
wmvp2r1: Discover run 848354755870848 TERMINATED SUCCESS. Added mvp.mjs --no-app (unticks the App output card for REQ-091). MVP #1 build walk submitted: run 749574691080896 (my-gcp), results /Workspace/Users/amr.ali@databricks.com/c98wmvp2/walks/wmvp2r1a_20261218T120500Z.
WAITING 749574691080896 my-gcp MVP #1 build walk; when Open MVP, submit MVP #2 with mvp.mjs --no-app, then walk REQ-099 and REQ-091
wmvp2r2: walk run 749574691080896 TERMINATED SUCCESS but its rows B04 to B06 FAIL: the MVP cell still read "Building…" at the 40 min wait limit (B01 to B03 PASS: Build MVP listed, wizard stepped, build started). The MVP build job itself (run 936292599354934, "go/inspire - MVP - AI005UC002 Prioritize Regions for Growth - v1", my-gcp) is still RUNNING (started 12:07Z, checked 12:51Z), so no Open MVP exists yet. Not resubmitting a build (it would collide with the running one).
REQ-099 NOT-WALKED (MVP #1 build still running).
REQ-091 NOT-WALKED (MVP #1 build still running; MVP #2 not yet submitted).
wmvp2r3: MVP #1 job 936292599354934 TERMINATED SUCCESS. Walk run 36931559477271 (results .../c98wmvp2/walks/wmvp2r3a_20261218T130337Z): B01 PASS, B04 Open MVP PASS, B05 MVP page data PASS (1 MVP ready, 1 App delivered), B06 assets green FAIL (not green: Dashboard, Alert; the App is fine). MVP #2 ("Detect Duplicate Customer Records", App unticked) submitted: walk run 640054788638616 (results .../walks/wmvp2r3b_20261218T130802Z).
REQ-099 NOT-WALKED (needs MVP #1 App open; walk after MVP #2 submit).
REQ-091 NOT-WALKED (MVP #2 build running).
wmvp2r4: MVP #1 App is inspire-live-walk-customer-6 (description "go/inspire use case AI005UC002 ... Prioritize Regions for Growth", RUNNING, users CAN_USE). MVP #2 ("Detect Duplicate Customer Records", App unticked) build job 60486627046449 (my-gcp) is still RUNNING (started 13:10Z); walk 640054788638616 only ended at its wait limit (B04 to B06 FAIL: cell still Building). Probe walk probe099.mjs (read-only, lists pages and buttons of the MVP App): run 226323883119187.
REQ-099 NOT-WALKED (probe of MVP #1 App in flight).
REQ-091 NOT-WALKED (MVP #2 build running).
