# c104w27r3 result (continues c104w27r2) (REQ-1403, REQ-1408, REQ-1414, REQ-1416, REQ-1417)

c104w27r1 row lines: none (it only submitted the installer; no row was walked).
c104w27r1 installer run 153683657928249 on my-gcp: FAILED, infrastructure (App compute stayed STARTING for 5 minutes; no product error). Resubmitted once on another profile.
Build: dry-run v1.6.2-rc.9 of branch HEAD 354cd64c1 (origin/dev d136a950c plus docs), my-uae, nothing published. Scratch App inspire-c98-c104w27r2 in existing catalog amrali_semunity (no catalog created). Installer run 1095305914409254.
Created (D-33 cleanup pending): App inspire-c98-c104w27r2 (my-uae), old App inspire-c98-c104w27r1 (my-gcp, from r1).

c104w27r2 row lines: none (no row walked yet). Its installer run 1095305914409254 on my-uae ended SUCCESS; App inspire-c98-c104w27r2 is RUNNING (deployment SUCCEEDED).
c104w27r3: submitted the start walk (journey.mjs --phase start: wizard check W01.., Discover launch on amrali_wwi.sales customers, customercategories, buyinggroups) as serverless run 7515810225381 on my-uae; results folder /Workspace/Users/amr.ali@databricks.com/walks_c104w27r3/c104w27r3_20261218T211654Z.
Created (D-33 cleanup pending): App inspire-c98-c104w27r2 (my-uae), old App inspire-c98-c104w27r1 (my-gcp), walk run 7515810225381.
WAITING 7515810225381 my-uae when the walk ends: export the results folder, record the wizard-skipped proof and the Discover session id, wait for Discover, then walk the five REQ rows at 1440x900 and 1280x800 (REQ-1408/1414/1416 need an MVP build run; submit it and write WAITING), then D-33 cleanup
