# a1177rb result (REQ-1177)
Rebased scratch/c98_q1177r10 (13 commits) onto origin/scratch/c103_merge3.
Conflicts: app/backend/server.js (took merge3's REQ-138 unresolved-column handling; same behaviour as the REQ-1177 fix, a duplicate), app/backend/test/valueTotalsMeasured.test.js (kept both tests, both fake-warehouse cases and both state fields; no assertion changed or removed).
merge-tree vs c103_merge3 PASS clean | valueTotalsMeasured.test.js PASS 8/8 | noCompanyNames PASS | notebook cmp PASS, bundle leaves no diff
No apps, jobs, alerts, dashboards or Genie spaces created.
DONE 9fd9569a1
