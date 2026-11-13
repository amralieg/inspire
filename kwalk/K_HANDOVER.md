# K handover: rc.7 live walk (lane K)

App under test (rc.7, then rc.7b/rc.8 in place): https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com
Inspire database: inspire_kinds_rc7._inspire. Warehouse: 0ece1cdc84e98661. Never inspire-kinds (rc.6, Amr's demo).

## Discover baseline (rc.7)
- walk-rc7: session 5199055717730997259, run 383748871400314, AI Enhanced Discovery, 4-level strategy.
- Started 14:34:23Z, pipeline complete 15:23:29Z: 49 min wall, documents on (baseline).
- Result: TERMINATED SUCCESS with warning: 5 artifact steps failed (CSV, Markdown, Excel, PDF, JSON). JSON: no View permission on 21569264256402. Output folder /Workspace/Users/<AMR_EMAIL>/inspire_output not writable by the App.
- 72 use cases. walk-rc7-nodocs was NOT run (documents cannot be turned off at launch; falls back to PDF Catalog).

## Harness fixes (kwalk)
- walk.mjs clickTab: 3 s settle after each tab click (the App renders late).
- checks.mjs new: todoCountOnce (REQ-086), noNotFound (REQ-085), chooseDemo (Choose a demo select), openWizard (Start use case MVP may open the wizard by itself), nextUntil (Next until target text; stepper items are not clickable), clickContaining (labels with a description), checkedRadio (radio role), vibesAboveFold regex (Anything else Genie).
- plan.mjs labels: Across all runs; Build next; use case catalog; Money at stake (not calculated); Review-first flow for every Build row; REQ-085 rewritten (My work needs a built demo MVP: manual). REQ-079, 085, 086 rows added. Rebuild plan: node make_plan.mjs.
- Known harness limits: a row fails on timing if the App lags past 15 s; re-run the row alone before reporting a FAIL.

## How to run
- Plan: cd kwalk && node walk.mjs --list (71 rows).
- R1 (G4, G9, G11, 085): node walk.mjs --app <URL> --runner R1 --write --out runs/<tag>/R1
- R2 (G1, G2): same with --runner R2 --mvp <MVP-A URL> --mvp-e ... (MVP URLs from the App's Run page)
- R3a (G3, G7, G12): --runner R3a ; R3b (G5, G6, G8, G10): --runner R3b
- Launch: node launch_rc7.mjs discover --app <URL> --db inspire_kinds_rc7._inspire ; then wait --run <id> ; usecases --session <sid> ; mvp --session <sid> (plan only) ; mvp --session <sid> --submit (only after plan is clean and the go is given).
- Monitor: monitor_rc7.sh <run_id> <session_id> (reads App routes, not __inspire_step, which is App-SP only).
- Max two browsers. One process per runner. Never kill by pattern.

## MVP specs (specs/mvp_plan.json)
| Slot | Use case id | Source | Spec notes |
|---|---|---|---|
| A forecast | N06-U06 | samples.nyctaxi.trips -> inspire_kinds_rc7.walk_rc7e.nyctaxi_trips | app_access sp, app_backend delta, Genie on, daily schedule |
| B entity matching | N01-U01 | inspire_kinds.airline_e2e_rc4.pax_profile | app only |
| C brand money | N07-U04 | inspire_kinds.walk_rc7.walk_multibrand_sales, filter brand = Golden Crumbs | app + Genie |
| D bakery | N01-U02 | samples.bakehouse.* -> walk_rc7e copies | app only |
| E per-user | N04-U02 | inspire_kinds.walk_rc7.walk_multibrand_sales -> inspire_kinds_rc7.walk_rc7e.walk_user_sales | app_access user, app_backend lakebase |
Spec keys (validator): outputs.app_name, outputs.app_access (user|sp), outputs.app_backend (delta|lakebase), outputs.app_warehouse_id, config.warehouse_id.
Plan refused on rc.7 by the policy-read regression ("Amr Ali cannot read the access policies of the source table"). Not yet submitted on any rc.

## Samples copies (inspire_kinds_rc7.walk_rc7e)
nyctaxi_trips 21,932; bakehouse_sales_transactions 3,333; bakehouse_sales_franchises 48; bakehouse_sales_customers 300.

## MVP-E test data (inspire_kinds_rc7.walk_rc7e)
- walk_user_sales: CTAS copy of walk_multibrand_sales (3,333 rows). Row filter user_brand_filter ON (brand).
- walk_user_map: one row, <AMR_EMAIL> -> Golden Crumbs.
- user_brand_filter(brand): RETURN EXISTS (map row where user_email = current_user() and brand matches).
- FINDING: owner amr.ali still sees 3,333 rows (76 Golden Crumbs) with the filter attached. Platform question: the table owner bypasses the row filter. Identity B (REQ-060b) NOT-RUN, no second user.

## rc.7 status (latest)
| REQ | Status | Evidence |
|---|---|---|
| 001, 002, 003, 009 | PASS | wizard steps seen (rc.7, R1 rerun) |
| 010 | PASS | Fast pages (Lakebase) and Delta labels |
| 060 | PASS | Sensitive data and Fast pages pre-selected |
| 004 | MANUAL | Money at stake screen seen; rule entry is a write step |
| 027, 078 | PASS | Across all runs; at stake; Build next |
| 085 | MANUAL | both demos open, no 404; My work needs a built demo MVP |
| 077 | FAIL | 5 artifact steps failed in walk-rc7 (output folder, JSON permission) |
| 019, 020, 023, 026, 063 | not reproduced on rc.7 | need Review card or built MVP |
| 070, 075, 076, 079 | MANUAL | CLI/CI or Review checks |
| R2, R3a, R3b rows | BLOCKED | no MVP submitted on rc.7 (policy-read) |
runs/rc7/report.md predates the harness fixes: use the table above for the latest status.

## Open items
- REQ-085: "See Demo" works now; My work only exists inside a built demo MVP (showcases nyctaxi and tpcds list none). Walk on a built demo MVP.
- Policy-read regression (rc.7): blocks every MVP plan. Fix in rc.7b (lane fix-policyread).
- Owner row-filter bypass: platform question for Amr.
- nodocs timing run: not expressible on rc.7; run on rc.7b with no formats, compare against 49 min.
