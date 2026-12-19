# he2e01 (REQ-E2E-01, my-aws)
Step 1: origin/dev dc1836acb carries the code fixes for REQ-E2E-01 (72c23f3ae, 6d08c898f, 02540d99b, dbbcb5246, bdf54958f); the ledger row still waits on one live chain walk B04-B06 that ends green. Latest attempt wke2e01c106r1c1r4: B04-B06 FAIL because the MVP build run was cancelled outside the App (infra), no product defect found. No code change needed so far.
REQ-E2E-01-build PASS dry-run v1.6.2-rc.9 from origin/dev dc1836acb (leak scan 0 hits), wheels via proxy, assets 209 files.
REQ-E2E-01-install RUNNING drive_install of v1.6.2-rc.9-dry as scratch App inspire-c98-he2e01 on my-aws, upload of 43 parts done, installer job pending.
REQ-E2E-01-fixture PASS own schema amr_ali_cat.c98_he2e01_fx (customers, products, orders, support_tickets).
REQ-E2E-01-install PASS installer run 413261065351398 SUCCESS, App inspire-c98-he2e01 RUNNING https://inspire-c98-he2e01-7474654331476930.aws.databricksapps.com (supersedes the RUNNING line above)
REQ-E2E-01-CHAIN_start PASS journey.mjs --phase start run 395825083687891 my-aws, 13/13 rows PASS (J01-W09, M01) at desktop, console/page/4xx-5xx empty, assets index-CxDsy3Oh.js/index-BHxzpTyg.css, session 1797676935250112694, discovery run 399721728277164 launched 10:42Z; results /Workspace/Users/amr.ali@databricks.com/c98he2e01w/he2e01s_20261219T103925Z
