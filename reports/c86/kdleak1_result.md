# kdleak1 result: D-LEAK-1
D-LEAK-1 NOT-WALKABLE scratch/c98_kdleak1 3814bbfd0 origin/dev already satisfies the row; no code change (0 lines added/removed, src and tests). Evidence: (1) prior fix b27a6ed39 (qak1r1) is contained in origin/dev (git branch -r --contains); (2) the leaking publish commit is not an object in this clone of dev history, so no force-push is needed or attempted; (3) dev holds the publisher guard app/scripts/ledger_publish.py (refuses without INSPIRE_LEDGER_PRIVATE_NAMES) and node --test backend/test/noCompanyNames.test.js passes 11/11 on origin/dev 3814bbfd0; (4) earlier serverless proof: run 934495433828290 on my-aws, ledger_leak_gate_test.py 38 passed, 0 failed.
Skipped (destructive, Amr only): any rewrite of public history for the old leaking commit. Not needed on dev as shown above.
No App, job, alert, dashboard or Genie space created; nothing to delete (D-33).
DONE 3814bbfd0
