REQ-221 NOT-WALKABLE 85941850f row is a frontend test-suite failure, not a UI flow; origin/dev already satisfies it (no code change needed)
Evidence on origin/dev 85941850f (local node --test, prebundle setup): wheelScroll.ui + wheelRegions.ui + implementMvp.ui = 16/16 pass (incl. Uninstall sends one uninstall version, wizard bounded to the 800 px viewport); implement.ui = 66/66 pass (incl. use case details drawer closes with Escape and leaves the Build progress card in place).
Earlier attempt m221 (origin/scratch/c98_m221, DONE 8e6c7589c) reached the same result; re-confirmed here on the newer dev. No commit on dev names REQ-221; the fix landed under other SHAs (ledger commit d36d0ec03 is not in dev history).
No App, job, alert, dashboard or Genie space created (D-33: nothing to delete). No serverless run submitted (CI hold). Full-suite GitHub CI run not cited; the coordinator runs full CI.
DONE 74f08780d
