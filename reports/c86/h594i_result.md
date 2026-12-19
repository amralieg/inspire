# h594i result (REQ-594i, remove the 20M cap: the sum is real)

Step 1: origin/dev 85941850f already satisfies the row. The fix landed in 21fca53fa (removes the display cap and the case ceiling).
Closing grep on origin/dev for VALUE_DISPLAY_CAP and CASE_CEILING in app/ (js, jsx, py, mjs, excluding node_modules): only two hits, both tests asserting the constant is undefined (backend/test/r594_plausibility.test.js:17, frontend/test/r594_valueCap.test.mjs:18).
Local run of both test files on origin/dev: 7 tests, 7 pass, 0 fail (T-594-i-01..06, RC11K-K03-03). Node suites on serverless are on hold (REQ-1471), so GitHub CI for the coordinator's merge is the node proof.
Step 3: live proof reused from wb26r6 (origin/scratch/c98_wb26r6, reports/c86/wb26r6_result.md). Build d3e8b1a94 (v1.6.2-rc.9) is an ancestor of origin/dev. Walked on my-uae, App inspire-c98-wb26r2: desktop 1440x900 run 486648109757670 and laptop 1280x800 run 672563642720711, R01_list, R02_detail, R03_value PASS, 0 console errors, no 4xx/5xx. Page "Value so far $382K" equals the SQL sum 381121.86 for the saved state (the one card that differs was re-saved after the screenshot). I did not re-walk and installed nothing.
D-33: I created no App, job, alert, dashboard or Genie space. Cleanup of App inspire-c98-wb26r2, folder c98wb26r2 and schema inspire_walk_uae2 stays with the wb26r6 session (its WAITING line).

REQ-594i PASS 85941850f origin/dev already has 21fca53fa; tests 7/7 pass; live walk wb26r6 runs 486648109757670 and 672563642720711 on d3e8b1a94 (ancestor of dev)
DONE ad88b84bf
