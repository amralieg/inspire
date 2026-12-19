# wke2e01c106 (REQ-E2E-01 live walk)
Dev tip walked: 18c9caed50b2cf9eca89632988f1c5c73b2d87a4. Build v1.6.2-rc.1 (dry-run, app+agent from that tip). Profile my-uae, catalog inspire_01, scratch App inspire-c98-wke2e01 (https://inspire-c98-wke2e01-3642885996758754.14.azure.databricksapps.com), warehouse 0ece1cdc84e98661.
Prior walks (qe2e01r1-r5 on my-aws): r5 B04/B05 PASS, B06 FAIL (MVP had no dashboard/alert); no we2e01* branches exist.
Setup notes: venv at ~/c98w/wke2e01c106/venv has databricks-sdk; settings ~/rcset_wke2e01c106.json; assets extracted to ~/c98w/wke2e01c106/assets; release symlinked work/v1.6.2-rc.1 -> v1.6.2-rc.1-dry.
Created (D-33 cleanup owed): App inspire-c98-wke2e01, workspace folder /Users/amr.ali@databricks.com/c98wke2e01, installer job run 435899834412512.
REQ-E2E-01-install PASS installer run 435899834412512 SUCCESS on my-uae; App inspire-c98-wke2e01 RUNNING (databricks apps get), build v1.6.2-rc.1 from dev 18c9caed5
REQ-E2E-01-SETUP-SKIP_desktop PASS 1440x900 walkSetupSkipped.mjs run 1008501185722298 my-uae, https://inspire-c98-wke2e01-3642885996758754.14.azure.databricksapps.com; envSkipsSetupWizard=true, no wizard text, served assets index-DI01s6Qu.js/index-BHxzpTyg.css, console/page/4xx-5xx empty; shot walks/wke2e01c106r1_20261219T052640Z/shots/SETUP-SKIP_desktop.png
REQ-E2E-01-SETUP-SKIP_laptop PASS 1280x800 same run, same probe, shot SETUP-SKIP_laptop.png
