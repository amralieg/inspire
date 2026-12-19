# xreq1376 result (REQ-1376)
Step 1: origin/dev 65749d6aa already satisfies the row. Fix 6d08c898f (implement_foreign_page_tables in app/inspire_lib.py, refuses page tables another principal owns) is an ancestor of dev. Test and fix code are unchanged between 0c118ff2a and dev 65749d6aa (git diff empty for the test file and for the foreign_page code in inspire_lib.py).
Proof on record: serverless py run 549019556324685 on my-aws, test_d_c90_03_foreign_page_tables.py 2 passed, 0 failed (from q1376g7r1, origin/scratch/c98_q1376g7r1). Laptop 1280x800 B04 PASS earlier (run 489361400117086, my-adp, q1376r2sr4).
Not re-run: no new serverless run (same code and test as the passing run; no new my-adp run per Governor 18). Local pytest unavailable on this Arclet.
Not worked on: B06 dashboard/alert not green (separate row), any code change. No assets created (D-33 nothing to delete). Lines added/removed: src 0/0, tests 0/0.
REQ-1376 FIXED 6147bc9af fix 6d08c898f already in origin/dev; serverless py run 549019556324685 PASS 2/0 on my-aws
DONE 6147bc9af
