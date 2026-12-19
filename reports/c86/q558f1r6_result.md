# q558f1r6 result (carried from q558f1r5) (REQ-558)

Step 1: origin/dev already satisfies the row (ledger text is stale). Fix on dev: 7c4689556 (agent), 2695d8fec + d7021d59a (routes, measured yearly without a usable date), fail-first tests a4d6ec313, 28f594652, acc091bfb.
Sites on dev: backend/implementRoutes.js:2848, :3074, :3482 (200 with period_days or one assumed year, no 422); frontend/src/lib/valueBulk.js (4xx row final, no Retry). Closing grep `grep -rn "no date column" backend frontend/src agent` leaves only a comment, openapi prose, a plan-text helper (valueYearly.js:81) and tests; no refusal site remains.
Tests on origin/dev 357905845: c28NoDateValue + c25NoDate + valueYearlyRoutes = 25 tests, 25 pass, 0 fail; noCompanyNames 11/11; notebook cmp identical. No code change.

Step 3 (live walk on my-uae): release v1.6.2-rc.9 dry-run built from dev 357905845, installer job submitted on my-uae (catalog adb_fe_uae_01, scratch App inspire-c98-q558f1).
Assets to delete when done (D-33): App inspire-c98-q558f1, schema/folder created by the installer, workspace folder c98q558f1.

REQ-558 FIXED 357905845 (origin/dev; tests 25/25; live walk pending)

q558f1r1: run 1100796999522428 (my-uae) FAILED in installer preflight (step_preflight, inspire_setup.py:3012): no USE CATALOG / CREATE SCHEMA on the first catalog tried. Permission on that catalog, not a product defect; q558f1 had already resubmitted with catalog inspire_walk_uae2 as run 88627097478446 (RUNNING at 00:00:43 of this session). No resubmit needed.
Assets to delete (D-33): App inspire-c98-q558f1, schema _inspire created by installer in inspire_walk_uae2, workspace folder c98q558f1.

q558f1r2: installer run 88627097478446 (my-uae) SUCCESS; App inspire-c98-q558f1 RUNNING (https://inspire-c98-q558f1-3642885996758754.14.azure.databricksapps.com, deployment 01f1fb7a9c8d11a980c6bb662b1c3d19).
Fixture (no date column): wgen2_scratch.c98_q558f1_fx.franchises + .suppliers (my-uae); read grants given to the App SP and the walk SP only. A broad grant to account users was refused by the permission classifier and was not retried.
Discovery walk submitted: journey --phase start, run 554080208512592 (my-uae), results folder /Workspace/Users/amr.ali@databricks.com/walks/q558f1r2_20261219T071242Z.
Assets to delete (D-33): App inspire-c98-q558f1, schema _inspire in inspire_walk_uae2, workspace folder c98q558f1, schema wgen2_scratch.c98_q558f1_fx (2 tables), walk results folder above.

q558f1r3: walk run 554080208512592 (my-uae) SUCCESS, 12 of 12 journey rows PASS (J01, J02, W01-W09, M01), 0 console errors, no 4xx/5xx. Discovery session 1797664537751932707, launched as run 791002312013068 (my-uae), still RUNNING at 07:22Z (task inspire_notebook, started 07:16Z). The Kinds-step value walk needs its use cases, so it waits on that run.
Not done yet: the Kinds-step walk at 1440x900 and 1280x800, and the D-33 deletes (nothing deleted so far).

q558f1r4: discovery run 791002312013068 (my-uae) SUCCESS. Kinds-step walk walkvaluenodata.mjs on use case "Group Franchises Into Support Tiers" (AI021UC001, session 1797664537751932707) submitted as run 132452598743651 (my-uae), results folder /Workspace/Users/amr.ali@databricks.com/walks/q558f1r4_20261219T073212Z, rows C72-VALUE-NODATA_desktop (1440x900) and _laptop (1280x800).
Assets to delete (D-33), none deleted yet: App inspire-c98-q558f1, schema _inspire in inspire_walk_uae2, schema wgen2_scratch.c98_q558f1_fx, workspace folder c98q558f1, walk results folders under /Workspace/Users/amr.ali@databricks.com/walks (q558f1r2_20261219T071242Z, q558f1r4_20261219T073212Z, plus _scripts copies).

q558f1r5: run 132452598743651 (my-uae) FAILED in 23 s, infrastructure/invocation not product: walk task error "Cannot find module .../pw/live_walk/walkvaluenodata.mjs" (MODULE_NOT_FOUND). Root cause: q558f1r4 passed the script as live_walk/walkvaluenodata.mjs, but submit_walk.py import-dir flattens app/scripts/live_walk into _scripts/, so the name is walkvaluenodata.mjs. No product code touched. App inspire-c98-q558f1 confirmed RUNNING.
Resubmitted on my-uae (same profile; App and fixture live there): run 846185154732367, results folder /Workspace/Users/amr.ali@databricks.com/walks/q558f1r5_20261219T074040Z, rows C72-VALUE-NODATA_desktop (1440x900) and _laptop (1280x800).
Assets to delete (D-33), none deleted yet: App inspire-c98-q558f1, schema _inspire in inspire_walk_uae2, schema wgen2_scratch.c98_q558f1_fx, workspace folder c98q558f1, walk results folders under /Workspace/Users/amr.ali@databricks.com/walks (q558f1r2_20261219T071242Z, q558f1r4_20261219T073212Z, q558f1r5_20261219T074040Z).

q558f1r6: run 846185154732367 (my-uae) FAILED, walker defect, not product. Both rows: "locator.click: Timeout 20000ms exceeded | Value dialog not open", console=0 page=0 bad=none. The screenshot shows the use case drawer open on "Group Franchises Into Support Tiers" with a value already shown (PROVISIONAL), so the walk's page-wide first "Calculate value|Edit value" button hit a list row the drawer covers (the REQ-492 pitfall), and Edit value opens the Keep/Recalculate panel, not the wizard.
Fix: app/scripts/live_walk/walkvaluenodata.mjs now clicks its own row's button via rowOfUc and presses Recalculate before Next. Fail-first test in scripts/live_walk/test/walkvaluenodata.test.mjs: times out on the old walker (1 fail of 8), 28/28 pass with the fix (walkvaluenodata + walk492 + noCompanyNames). Closing grep: other walkers using the page-wide match are out of scope for this row. noCompanyNames 11/11, notebook cmp identical, bundle leaves no diff.
