# walke2e02: REQ-E2E-01 live walk on pinned build (dev c7841cd1b), my-gcp
App: https://inspire-c80-walk634n-8259555029405006.gcp.databricksapps.com (state RUNNING, deployment 01f1f87113d519709332f7206be5e34d). Not touched: other active runs of the App SP (D-ruling: no install, no block).
Build check: served index-CJWa6a3o.js + index-DW2VG1eW.css = dist/index.html at c7841cd1b; /api/defaults agentVersion v1.6.2, envSkipsSetupWizard true (wizard skipped). Pre-check run 758653824024769.
Tables used (visible in wizard Data step, W03 PASS): samples.tpch.orders, samples.tpch.customer, samples.tpch.lineitem, samples.tpch.part.
Results (shots/, results.json, walk.log) under /Workspace/Users/amr.ali@databricks.com/walks/<folder> on my-gcp: e2e_start_desktop_20261215T112717Z, e2e_start_laptop_20261215T112732Z.
E2E-01 R01 Discover start 1440x900 PASS journey.mjs --phase start run 967972585577807: J01 home, J02 Get Started, W01..W09 wizard (Start, Path, Data 4 tables, Classify, Links, Filters, Domains, Review, Launch), M01 monitor; 12/12 rows PASS, 0 console errors, 0 4xx/5xx; shots W01..W09,M01 per row id; session 1797334152515750314, discover job run 1009908738645751
E2E-01 R01 Discover start 1280x800 PASS journey.mjs --phase start --vp laptop run 473882298254556: same 12/12 rows PASS, 0 console errors, 0 4xx/5xx; session 1797334189410593162, discover job run 467950726500123
E2E-01 R02 Review/value 1440x900 WAITING run 571810707197874 (journey.mjs --phase review --wait: polls Monitor up to 95 min, then Review list, detail, Calculate value)
E2E-01 R02 Review/value 1280x800 WAITING run 553763779612452 (same, laptop)
Not yet walked: docs (journey_docs.mjs --session <id>), Build MVP, run MVP, App/dashboard/Genie/alert green.
Assets created (D-33, delete once the chain is recorded): two Discover sessions above and their jobs/tables under the App's inspire database; no Apps, dashboards, Genie spaces or alerts yet.
NEXT STEP: when runs 571810707197874 and 553763779612452 finish, export results, record R02, then run journey_docs.mjs for each session, then Build MVP (rowwalk/walk script for MVP), run MVP, and verify App/dashboard/Genie/alert.
WAITING 571810707197874 553763779612452 export their results folders, record R02, then docs/MVP walks per NEXT STEP
