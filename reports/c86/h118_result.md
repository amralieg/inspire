# h118 result (REQ-118)
Step 1: origin/dev (dc1836acb) already satisfies the row: fix 6bccea573 (key measure with no rows swaps to the nearest measurable value or is marked unmeasurable; the use case is dropped when no measure remains) is an ancestor of origin/dev. No product change in this branch.
Test: app/agent/tests/unit/rc14_key_measure_test.py, 3 passed (pytest, this branch = origin/dev + this file).
Walk: wb08r2, wb08r3 and wb08r4 all recorded REQ-118 BLOCKED as not reachable from the UI (needs a Discover proposal whose key measure matches 0 rows). I did not install an App.
REQ-118 NOT-WALKABLE scratch/c98_h118 dc1836acb fix 6bccea573 on dev; rc14_key_measure_test.py 3/3 passed; no UI path produces a 0-row key-measure proposal. Created no Apps, jobs or schemas (D-33 nothing to delete).
DONE dc1836acb
