# walk445p (REQ-445 MVP post phase R04 value vs SQL, R05 uninstall), branch fix/c93_walk445p (walk445o b2827be72 + origin/dev merged), my-uae
P1 install: host App inspire-c93-walk445p, build from origin/dev merge cf6132d835 (tag v1.6.2 stamp), App zip staged as .bin then copied to .zip by cp run 907596443672308 SUCCESS, installer run 959551446260321 RUNNING after 5 min
CREATED (D-33 list): App inspire-c93-walk445p; schema inspire_01.c93_walk445p (volume rel); schema inspire_01._inspire (made by install); workspace folder /Workspace/Users/amr.ali@databricks.com/inspire-install-c93walk445p; walk results folders walks_c93walk445p*; jobs made by the install/walks (ids recorded at cleanup)
NOT WORKED ON: P2 MVP build, P3 R04, P4 R05, cleanup, other REQ rows
P1 install run 959551446260321 TERMINATED SUCCESS, App https://inspire-c93-walk445p-3642885996758754.14.azure.databricksapps.com RUNNING
Seeded 5 neutral tables inspire_01.c93_walk445p.{customers,orders,invoices,leads,opportunities} (cleaned with the schema)
P2a Discover start submitted: journey.mjs --phase start run 420543803576587, results /Workspace/Users/amr.ali@databricks.com/walks_c93walk445p/start445p_20261216T045655Z
P2a run 420543803576587 FAIL, root cause DATA GRANT (not walk script, App or platform): W03_data timeout, the wizard lists inspire_01.c93_walk445p as "go/inspire cannot read this yet" (walk.log, fail_W03_data_desktop_light.txt); the App SP b4c92a39 has no SELECT on inspire_01 (D-47)
Fix: moved the 5 tables to fixture catalog inspire_walk_uae2.c93_walk445p (App SP already has SELECT there), resubmitted once: run 221705301437217, results /Workspace/Users/amr.ali@databricks.com/walks_c93walk445p/start445p2_20261216T050249Z
CREATED also: schema inspire_walk_uae2.c93_walk445p (5 tables)
WAITING 221705301437217 when TERMINATED: session id from results.json, then walk445_mvp.mjs --phase build --session ID --uc "Prioritize Stalled High-Value Leads", then R04/R05 and D-33 cleanup. If it fails again: BLOCKED with evidence, then cleanup
