# walk608n (REQ-608 UI flow, live walk of the Review/Value rows R01_list, R02_detail, R03_value on dev c048bab06)
Note: featwalkB_result.md is not on dev (reports/ removed from dev, REQ-1011) and no REQ-608 row in the ledger lists live rows beyond the probe rules; the live rows are the journey review rows R01_list, R02_detail, R03_value (R03 = PUT /api/inspire/value 200 on an own session, journey.mjs:162).
R00 BLOCKED install not finished (hybrid build: v1.6.2 wheels/CLIs plus dev c048bab06 notebook assets and dev App zip with committed frontend dist; asset set notebook files verified identical to dev pins). Installer run 165392175164186 on my-aws (task cp TERMINATED SUCCESS, task installer RUNNING at write time, App inspire-c90-walk608n created, not yet deployed).
R01_list BLOCKED not started (needs install, then journey --phase start on 4 fixture tables, Discover run, then --phase review)
R02_detail BLOCKED not started
R03_value BLOCKED not started
Created, to delete (D-33): App inspire-c90-walk608n; schema <scratch>.c90_walk608n_tmp (volume rel, 358 MB tar); schema <scratch>.c90_walk608n_fx (4 fixture tables); workspace folder inspire-install-c90-walk608n (includes walks/ results); local folder c90/walk608n.
WAITING 165392175164186 when TERMINATED SUCCESS: check /api/defaults envSkipsSetupWizard and served asset hash = dev dist, then submit_walk.py journey.mjs -- --phase start --tables <fx tables>, then --phase review --session ID --wait.
