REQ-221 NOT-WALKABLE 8e6c7589c row is a frontend test-suite failure, not a UI flow; origin/dev already satisfies it (no code change needed)
Evidence on origin/dev 8e6c7589c (local node --test, prebundle setup): wheelScroll.ui + wheelRegions.ui + implementMvp.ui = 16/16 pass (incl. "Uninstall this use case ... sends one uninstall version", wizard bounded to 800 px viewport); implement.ui = 66/66 pass (incl. "use case details ... drawer that closes with Escape and leaves the Build progress card in place").
The ledger's fix commit d36d0ec03 is not in the origin/dev history (rewritten by merge trains); no commit on dev names REQ-221. The four failing tests from the row now pass, so the fix landed under other SHAs.
No App, job, alert, dashboard or Genie space created (D-33: nothing to delete). No serverless run submitted (CI hold). GitHub CI run for full-suite confirmation: not cited, coordinator runs full CI.
DONE 8e6c7589c
