# walk634k (REQ-634, builder for Coordinator 80)
Premise correction: run 888106907567242 only clicked "start MVP". The generation is run 799241362339752 (TERMINATED SUCCESS, ended ~01:25Z on my-gcp). Generated App: inspire-live-walk-customer-2 (https://inspire-live-walk-customer-2-8259555029405006.gcp.databricksapps.com, created 00:38Z, use case AI002UC002). Dashboard 01f1f81f756410b9a63bfad22c52a8cf (created 00:35Z). Alerts: `databricks alerts list --profile my-gcp` returned [] (0). Walk: walk634_gen.mjs, serverless run 843528071153232 (TERMINATED SUCCESS), results in workspace folder /Workspace/Users/amr.ali@databricks.com/c80_walk634k/w634k_gen_20261215T014007Z (screenshots T-APP-01..05_{desktop,laptop}.png, DASH_{desktop,laptop}.png, rows.json, walk.log). Walk ran from script file on origin/scratch/c79_walk634j (eb30c0a2f); submit_walk.py from origin/scratch/c78_walk616h.

R01 FAIL generated App 1440x900: opened /, http 200 but page says "This App could not start / The App answered HTTP 500"; console error 500 GET /api/app; no nav, 0 rows/cards (T-APP-01..05 all FAIL; screenshots T-APP-0x_desktop.png; run 843528071153232)
R02 FAIL generated App 1280x800: identical (T-APP-0x_laptop.png; run 843528071153232)
R03 FAIL dashboard 1440x900: dashboard exists, ACTIVE, 36 widgets, 10 datasets, 7 return rows, 3 fail with UNBOUND_SQL_PARAMETER (Signal and Ticket events: filter_2; Findings by main anomaly driver parts: filter_3); DASH_desktop.png; dash_datasets.json
R04 FAIL dashboard 1280x800: same 3 failing datasets; DASH_laptop.png
R05 FAIL alert exists and is scheduled: alerts list returned [] after generation SUCCESS; no alert was created

Product defects (not fixed, per brief): (1) generated App answers 500 on GET /api/app and shows "could not start"; (2) dashboard datasets reference unbound filter parameters filter_2 / filter_3; (3) generation creates no alert. Root causes not investigated. Not worked on: App 500 root cause (App logs not read), my-uae, my-aws, product code.

DONE fbd2edea4
