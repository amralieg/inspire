# wke2e01c106r1c1 (REQ-E2E-01 chain walk, my-aws)
Inherited rows from wke2e01c106r1 (App on my-uae):
REQ-E2E-01-install PASS installer run 435899834412512 SUCCESS on my-uae; App inspire-c98-wke2e01 RUNNING (databricks apps get), build v1.6.2-rc.1 from dev 18c9caed5
REQ-E2E-01-SETUP-SKIP_desktop PASS 1440x900 walkSetupSkipped.mjs run 1008501185722298 my-uae, https://inspire-c98-wke2e01-3642885996758754.14.azure.databricksapps.com; envSkipsSetupWizard=true, no wizard text, served assets index-DI01s6Qu.js/index-BHxzpTyg.css, console/page/4xx-5xx empty; shot walks/wke2e01c106r1_20261219T052640Z/shots/SETUP-SKIP_desktop.png
REQ-E2E-01-SETUP-SKIP_laptop PASS 1280x800 same run, same probe, shot SETUP-SKIP_laptop.png
REQ-E2E-01-install2 PASS dry-run v1.6.2-rc.9 built from dev + inherited rows (leak scan 0 hits), installer run 270219513843408 SUCCESS on my-aws; App inspire-c98-wke2e01c1 RUNNING https://inspire-c98-wke2e01c1-7474654331476930.aws.databricksapps.com
REQ-E2E-01-fixture PASS own schema amr_ali_cat.c98_wke2e01c1_fx (customers, products, orders, support_tickets); grants to App SP and walk SP done
REQ-E2E-01-CHAIN start phase submitted: journey.mjs --phase start run 566922330184751 my-aws, results folder /Workspace/Users/amr.ali@databricks.com/c98wke2e01c1w/wke2e01c106r1c1_20261219T064148Z; no row verdict yet; review, docs, Build MVP and run MVP not started
D-33 cleanup OWED: App inspire-c98-wke2e01c1, workspace folders c98wke2e01c1 and c98wke2e01c1w, schema amr_ali_cat.c98_wke2e01c1_fx, install schema in amr_ali_cat_02; builder-local work folder ~/c98w/wke2e01c106r1c1
REQ-E2E-01-CHAIN_start PASS journey.mjs --phase start run 566922330184751 my-aws, 12/12 rows PASS (J01,J02,W01-W09,M01: console/page/4xx-5xx empty except benign aborted POST /api/run/check on W04), assets index-DI01s6Qu.js/index-BHxzpTyg.css, session 1797662683892481318, discovery run 857354357948291 launched 06:45Z, Value calls 200
