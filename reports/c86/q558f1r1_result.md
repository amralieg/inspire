# q558f1 result (REQ-558)

Step 1: origin/dev already satisfies the row (ledger text is stale). Fix on dev: 7c4689556 (agent), 2695d8fec + d7021d59a (routes, measured yearly without a usable date), fail-first tests a4d6ec313, 28f594652, acc091bfb.
Sites on dev: backend/implementRoutes.js:2848, :3074, :3482 (200 with period_days or one assumed year, no 422); frontend/src/lib/valueBulk.js (4xx row final, no Retry). Closing grep `grep -rn "no date column" backend frontend/src agent` leaves only a comment, openapi prose, a plan-text helper (valueYearly.js:81) and tests; no refusal site remains.
Tests on origin/dev 357905845: c28NoDateValue + c25NoDate + valueYearlyRoutes = 25 tests, 25 pass, 0 fail; noCompanyNames 11/11; notebook cmp identical. No code change.

Step 3 (live walk on my-uae): release v1.6.2-rc.9 dry-run built from dev 357905845, installer job submitted on my-uae (catalog adb_fe_uae_01, scratch App inspire-c98-q558f1).
Assets to delete when done (D-33): App inspire-c98-q558f1, schema/folder created by the installer, workspace folder c98q558f1.

REQ-558 FIXED 357905845 (origin/dev; tests 25/25; live walk pending)

q558f1r1: run 1100796999522428 (my-uae) FAILED in installer preflight (step_preflight, inspire_setup.py:3012): no USE CATALOG / CREATE SCHEMA on the first catalog tried. Permission on that catalog, not a product defect; q558f1 had already resubmitted with catalog inspire_walk_uae2 as run 88627097478446 (RUNNING at 00:00:43 of this session). No resubmit needed.
Assets to delete (D-33): App inspire-c98-q558f1, schema _inspire created by installer in inspire_walk_uae2, workspace folder c98q558f1.
WAITING 88627097478446 my-uae when the installer run succeeds: confirm App inspire-c98-q558f1 is up, run discovery on a table with no date column, walk the Kinds step at 1440x900 and 1280x800, then delete the App and its schema
