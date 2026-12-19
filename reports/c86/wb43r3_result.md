# wb43r2 (continues wb43r1): live-walk proof for REQ-587a REQ-588 REQ-590 REQ-592 REQ-593c REQ-593f

Build: dry-run of origin/dev d3e8b1a94 as v1.6.2-rc.8-dry (work /home/amr.ali/c98w/wb43/work, settings ~/rcset_wb43aws.json).
Deviation: my-gcp refused the install ("Workspace has reached the maximum limit of 100 apps", installer run 181691981642056, step_create_app_and_find_sp, inspire_setup.py:1473). Deleting other Apps is not mine to do, so the same release is installed on my-aws (allowed by the PROFILE rule). Scratch App inspire-c98-wb43, catalog amr_ali_cat, fixture schema amr_ali_cat.wb43_fx (customers, orders), warehouse 7c313dcbcd3119c1.
Installer run on my-aws: 985480860313767.

Builder results read: 587a and 588 report DUPLICATE (no behaviour changed); 590, 592, 593c, 593f report DONE with earlier walks. Rows still need a walk on this build.

Walk plan for the next session (walk scripts committed on this branch: journey.mjs --row-groups / runDefaults probes, walk590.mjs, walk592.mjs):
1. After the installer succeeds: grant the App service principal USE CATALOG, USE SCHEMA, SELECT, READ METADATA on amr_ali_cat.wb43_fx; then journey.mjs --phase start --tables amr_ali_cat.wb43_fx.customers,amr_ali_cat.wb43_fx.orders --row-groups c_mktsegment --ttfuc (587a: meta.runDefaults all "now"; 588: row_groups.json vs SELECT DISTINCT c_mktsegment).
2. When the discovery run ends: walk590.mjs (API first_use_case_at vs SQL min step time), walk592.mjs (Prompt cache line vs ledger SQL), journey_docs.mjs (593c infographic page, 593f Problem/Opportunity, Solution, Benefits, Value and disclaimer in PDF and PPTX; analyse downloads with pypdf/python-pptx in /tmp/wb43venv).
3. D-33 cleanup at the end: delete App inspire-c98-wb43, installer job, walk folders, schema amr_ali_cat.wb43_fx; revoke the grants given to `account users` on c98_wk8_inst (USE CATALOG, wb43_fx schema) and drop c98_wk8_inst.wb43_fx (created on my-gcp, now unused).

Rows (build v1.6.2-rc.8-dry from dev d3e8b1a94, App https://inspire-c98-wb43-7474654331476930.aws.databricksapps.com, my-aws, walk run 524026078074313, session 179767037054416123, results /Workspace/Users/amr.ali@databricks.com/c98wb43r1/wb43r1_20261219T084729Z; served assets index-6Gvroceo.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css; 0 console errors, 0 4xx/5xx on all 12 steps; desktop 1440x900 only so far, 1280x800 not yet walked):
REQ-587a PASS meta.runDefaults = customer-customer-records now, order-order-management now (both "now"); shots/W08_review_desktop_light.png; walk run 524026078074313
REQ-588 PASS Row Groups picker on c_mktsegment listed HOUSEHOLD, AUTOMOBILE, FURNITURE, BUILDING, MACHINERY = SELECT DISTINCT c_mktsegment on amr_ali_cat.wb43_fx.customers (AUTOMOBILE, BUILDING, FURNITURE, HOUSEHOLD, MACHINERY, warehouse 7c313dcbcd3119c1); shots/W06_filters_desktop_light.png
Observed for 592: Monitor board showed "Prompt cache: unknown" at 240s while discovery ran (walk592 not yet run).
Discovery run 93729335911903 (App job on my-aws) is still RUNNING; first use case appeared at 258s (ttfucSeconds 258.428). Remaining: REQ-590, REQ-592, REQ-593c, REQ-593f, 1280x800 pass, D-33 cleanup.

wb43r3: discovery run 93729335911903 SUCCESS (5 use cases, inspire db amr_ali_cat._inspire, session 179767037054416123). Submitted on my-aws: walk590 run 393455310688969 (results /Workspace/Users/amr.ali@databricks.com/c98wb43r3/wb43r3_590_20261219T091005Z), walk592 run 1059585122909624 (.../wb43r3_592_20261219T091307Z), journey_docs run 891272449247300 (.../wb43r3_docs_20261219T091658Z). Each walk covers 1440x900 and 1280x800.
WAITING 393455310688969,1059585122909624,891272449247300 my-aws when all TERMINATED: export-dir each results folder, compare 590 first_use_case_at (req590_api.json) with SQL MIN(last_updated) of use-case step in amr_ali_cat._inspire.__inspire_step session 179767037054416123, 592 Prompt cache % with ledger SQL, read docs results for 593c/593f; record 590/592/593c/593f rows; D-33 cleanup (App inspire-c98-wb43, installer job, workspace folders, schema amr_ali_cat.wb43_fx, c98_wk8_inst grants)
