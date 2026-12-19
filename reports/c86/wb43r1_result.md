# wb43r1 (continues wb43): live-walk proof for REQ-587a REQ-588 REQ-590 REQ-592 REQ-593c REQ-593f

Build: dry-run of origin/dev d3e8b1a94 as v1.6.2-rc.8-dry (work /home/amr.ali/c98w/wb43/work, settings ~/rcset_wb43aws.json).
Deviation: my-gcp refused the install ("Workspace has reached the maximum limit of 100 apps", installer run 181691981642056, step_create_app_and_find_sp, inspire_setup.py:1473). Deleting other Apps is not mine to do, so the same release is installed on my-aws (allowed by the PROFILE rule). Scratch App inspire-c98-wb43, catalog amr_ali_cat, fixture schema amr_ali_cat.wb43_fx (customers, orders), warehouse 7c313dcbcd3119c1.
Installer run on my-aws: 985480860313767.

Builder results read: 587a and 588 report DUPLICATE (no behaviour changed); 590, 592, 593c, 593f report DONE with earlier walks. Rows still need a walk on this build.

Walk plan for the next session (walk scripts committed on this branch: journey.mjs --row-groups / runDefaults probes, walk590.mjs, walk592.mjs):
1. After the installer succeeds: grant the App service principal USE CATALOG, USE SCHEMA, SELECT, READ METADATA on amr_ali_cat.wb43_fx; then journey.mjs --phase start --tables amr_ali_cat.wb43_fx.customers,amr_ali_cat.wb43_fx.orders --row-groups c_mktsegment --ttfuc (587a: meta.runDefaults all "now"; 588: row_groups.json vs SELECT DISTINCT c_mktsegment).
2. When the discovery run ends: walk590.mjs (API first_use_case_at vs SQL min step time), walk592.mjs (Prompt cache line vs ledger SQL), journey_docs.mjs (593c infographic page, 593f Problem/Opportunity, Solution, Benefits, Value and disclaimer in PDF and PPTX; analyse downloads with pypdf/python-pptx in /tmp/wb43venv).
3. D-33 cleanup at the end: delete App inspire-c98-wb43, installer job, walk folders, schema amr_ali_cat.wb43_fx; revoke the grants given to `account users` on c98_wk8_inst (USE CATALOG, wb43_fx schema) and drop c98_wk8_inst.wb43_fx (created on my-gcp, now unused).


WAITING 524026078074313 my-aws walk journey.mjs --phase start (587a runDefaults, 588 row groups, ttfuc) results in /Workspace/Users/amr.ali@databricks.com/c98wb43r1/wb43r1_20261219T084729Z; when TERMINATED export-dir it, compare row_groups.json with SELECT DISTINCT c_mktsegment, record 587a/588 rows, then walk590, walk592, journey_docs with the session id
