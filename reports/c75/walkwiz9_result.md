# walkwiz9 result
Base scratch/c81_walkwiz8 merged with origin/dev 1cd29617e5 (build commit e31ff365ab, version v1.6.2). No product code changed. Built assets and release locally (PyPI and npm via the internal proxies), uploaded to my-adp, installed offline (local_files=1) with the workspace installer.
INSTALL PASS install run id 72670906865642 (TERMINATED SUCCESS) on my-adp; App inspire-c81-walkwiz9 RUNNING/ACTIVE; App URL https://inspire-c81-walkwiz9-7405617889454112.12.azure.databricksapps.com; build commit e31ff365ab; no job of the new service principal existed before install (new App)
GRANTS PASS SP feceadac-312c-4dba-88be-715ed8617a1b on catalog vibe_dryrun_smoke_v2: USE CATALOG, USE SCHEMA, SELECT, READ METADATA granted, then SHOW GRANTS returned:
  feceadac-312c-4dba-88be-715ed8617a1b | SELECT | CATALOG | vibe_dryrun_smoke_v2
  feceadac-312c-4dba-88be-715ed8617a1b | READ METADATA | CATALOG | vibe_dryrun_smoke_v2
  feceadac-312c-4dba-88be-715ed8617a1b | CREATE SCHEMA | CATALOG | vibe_dryrun_smoke_v2
  feceadac-312c-4dba-88be-715ed8617a1b | BROWSE | CATALOG | vibe_dryrun_smoke_v2
  feceadac-312c-4dba-88be-715ed8617a1b | USE CATALOG | CATALOG | vibe_dryrun_smoke_v2
  feceadac-312c-4dba-88be-715ed8617a1b | USE SCHEMA | CATALOG | vibe_dryrun_smoke_v2
WIZARD-SKIPPED UNPROVEN: a direct /api/defaults probe needs the PAT as bearer; reading the PAT from the CLI config was denied by the permission classifier, not worked around. The journey walk below opens the App as the walk SP and passes the wizard only if it is skipped; its result folder is the proof.
DISCOVER WAITING journey.mjs --phase start (tables vibe_dryrun_smoke_v2.b4_sales.pre_order, .price_list, b4_customer.profile) submitted via submit_walk.py, serverless run id 681686192522871; results folder /Workspace/Users/amr.ali@databricks.com/inspire_install/c81_walkwiz9/walk/walkwiz9_20261215T105642Z
Next (coordinator): when run 681686192522871 ends, read the results folder (wizard skipped? Discover session id), then --phase review --session <id> --wait, then walkwiz6_build.mjs for the READ METADATA gate rows (WIZ-B01..B13, REQ-054, REQ-062).
Cleanup (D-33): created and KEPT for the continuation: App inspire-c81-walkwiz9, workspace folder inspire_install/c81_walkwiz9, volume files vibe_dryrun_smoke_v2._install.logs/c81_walkwiz9 (358 MB tar; delete after the continuation). Deleted: nothing. Local scratch (assets, rel, cache) under /home/amr.ali/c81/walkwiz9.
WAITING 681686192522871 read the walk results folder, then continue with the review phase and the wizard gate walk
