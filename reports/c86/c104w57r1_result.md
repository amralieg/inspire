# c104w57 (REQ-1170, REQ-1177, REQ-1197)
Source change: none. Lines added/removed: src 0/0, tests 0/0.
Evidence on origin/dev (01c6a9641): REQ-1170 row-filter listing fix (REQ-803) is on dev as 17301a1fa; REQ-1177 and REQ-138 value-totals UNRESOLVED_COLUMN handling is on dev (baselinesOf in app/backend/server.js, test valueTotalsMeasured.test.js); REQ-1197 walk scripts on dev (q1197r7 merge b2fd28e62). Earlier branch commits for the same fixes were skipped as duplicates.
Build: dry-run v1.6.2-rc.9 of dev 01c6a9641, installing on scratch App inspire-c98-c104w57 (my-gcp, install catalog c98_wk8_inst), installer run 554936613917864.
REQ-1170 WAITING not walked yet (first install failed on infra, retry running)
REQ-1177 WAITING not walked yet (first install failed on infra, retry running)
REQ-1197 WAITING not walked yet (first install failed on infra, retry running)
Run 554936613917864 (my-gcp) failed on infrastructure: App compute stayed STARTING for 5 min (installer step_create_app_and_find_sp). Resubmitted once on my-uae, install catalog amrali_wwi (own schema only), scratch App inspire-c98-c104w57r1, run 782747880378908. The failed my-gcp App inspire-c98-c104w57 and its installer jobs still need D-33 cleanup.
WAITING 782747880378908 my-uae when SUCCESS: confirm setup wizard skipped, check served asset hash, then walk REQ-1170 (B01-B06), REQ-1177 (R515_value_totals), REQ-1197 (REQ-004, REQ-022) at 1440x900 and 1280x800 on catalog amrali_wwi via submit_walk.py (base /Workspace/..., '--' before walk args), then D-33 cleanup of inspire-c98-c104w57r1, inspire-c98-c104w57 (my-gcp) and installer jobs
