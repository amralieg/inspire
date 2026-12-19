# c104w104r1 result (REQ-AUD-02, REQ-AUD-03, REQ-AUD-04), continues c104w104
Code audit on origin/dev aa1381c5c: AUD-02 built (370252c37, 7ecc3ee20; RunsPlanStep.jsx, test c49Aud02Suggested), AUD-03 built and earlier walked PASS (REQ-1407, REQ-1442), AUD-04 built (c58277a7f, 6235f43ca; test 8536a68cc). No code change needed; live walks owed.
Fixture: schema c98_c104w104_src in the existing scratch catalog with 4 tables (customers, products, orders, events), my-gcp.
Predecessor left no App and no settings on this Arclet. r1 built dry-run v1.6.2-rc.9 of branch head and installed it on scratch App inspire-c98-c104w104r1 (my-gcp).
Install attempt 1 (run 970417487990776): INTERNAL_ERROR, "App compute did not reach ACTIVE after 5 minutes (still STARTING)" at step_create_app_and_find_sp: infrastructure. Resubmitted once on my-gcp (the fixture catalog lives there): run 487851522430618 TERMINATED SUCCESS. App state RUNNING, compute ACTIVE, URL https://inspire-c98-c104w104r1-8259555029405006.gcp.databricksapps.com
Not done: no live walk was run (no 1440x900 / 1280x800 screenshots, no asset-hash, console or 4xx/5xx check, no wizard-skipped proof). No walker for these rows was found (grep of repo for AUD-02/03/04 found none); the 2400s budget went on the two installs.
Lines added/removed: src 0/0, tests 0/0.
D-33 cleanup owed, NOT done (the continuation needs them): App inspire-c98-c104w104r1, schema amrali_wwi.c98_c104w104_src, workspace folder c98c104w104r1 on my-gcp.
REQ-AUD-02 BLOCKED walk not run, App installed (install run 487851522430618, branch head of scratch/c98_c104w104r1)
REQ-AUD-03 BLOCKED walk not run, App installed (install run 487851522430618, branch head of scratch/c98_c104w104r1)
REQ-AUD-04 BLOCKED walk not run, App installed (install run 487851522430618, branch head of scratch/c98_c104w104r1)
BLOCKED time budget spent before the walks; App is installed and RUNNING, next step is to write a walker per row and run it via app/scripts/live_walk/submit_walk.py on my-adp or my-gcp, then D-33 cleanup
