# q1376g7r1 result (continues q1376g7) (REQ-1376)
Earlier builders read: newest is q1376r2sr4 (DONE ac201a784). Row fixed by 6d08c898f (ancestor of origin/dev 0c118ff2a): implement_foreign_page_tables in app/inspire_lib.py refuses page tables another principal owns.
Live proof already on record from r2sr4: laptop 1280x800 B04 PASS on my-adp (run 489361400117086); desktop B04 FAIL was the walker picking the wrong use case. Not re-walked (REQ-AUD-16: walk is last step on the final build; no new my-adp run).
Serverless proof on dev 0c118ff2a: py suite test_d_c90_03_foreign_page_tables.py on my-aws, run 549019556324685. Node suites not submitted (CI hold D-G13-14). No code change, no assets created (D-33 nothing to delete).
REQ-1376 FIXED 6d08c898f in origin/dev (no new branch change)
Not worked on: B06 dashboard/alert not green (separate from REQ-1376), any code change.
REQ-1376 PASS 0c118ff2a serverless py run 549019556324685 on my-aws TERMINATED:SUCCESS, test_d_c90_03_foreign_page_tables.py 2 passed, 0 failed (junit 2/0). Fix 6d08c898f is in origin/dev. No code change, no assets created, nothing to delete (D-33).
DONE 15e2259a0
