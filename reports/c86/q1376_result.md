# q1376 result (REQ-1376)
Branch scratch/c98_q1376 from origin/dev 0ff89ebb9.
Step 1: the row (B04 desktop FAIL: page lists a table owned by another install, name collision in shared catalog) was fixed by 6d08c898f "merge targets skip Apps another install created; build refuses page tables another principal owns (REQ-E2E-01, D-C90-03)", an ancestor of origin/dev. Closing grep: implement_foreign_page_tables is defined at app/inspire_lib.py:30871 and called at :69556 (build refuses up front, table named).
Tests on current dev: app/agent/tests/test_d_c90_03_foreign_page_tables.py 2 PASS; node --test backend/test/implementGreenHub.test.js 9 pass 0 fail. No code change needed.
REQ-1376 FIXED 6d08c898f in origin/dev; live B04 walk on my-adp not yet run (install in progress).
