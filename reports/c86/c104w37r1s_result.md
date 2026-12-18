# c104w37r1s result (REQ-466, REQ-467, REQ-477, REQ-491, REQ-498)
Continues c104w37 (branch scratch/c98_c104w37; origin/scratch/c98_c104w37r1 was never pushed; its local folder is on another Arclet).
Build: dry-run release v1.6.2-rc.9-dry of origin/dev d136a950c, assets sha256 dc60687d84b9, app zip sha256 ce41d88850df.
Scratch App: inspire-c98-c104w37 on my-adp (state RUNNING, deployment 01f1fb25aed3170b961958d1fc3979f1 SUCCEEDED), https://inspire-c98-c104w37-7405617889454112.12.azure.databricksapps.com
Install: installer job run 435232153178626 TERMINATED:SUCCESS (its notebook output carries no log text, so wizard-skipped is proved by the smoke walk below).
No active job run of the App service principal on my-adp at 21:58Z (15 active runs, none naming the SP).
REQ-466 PENDING walk (34-column CSV needs a session with use cases; fresh install has none)
REQ-467 PENDING walk
REQ-477 PENDING (process ask, no UI surface)
REQ-491 PENDING (audit ask, no UI surface)
REQ-498 PENDING (release layout check: 4 assets)
Created, to clean up (D-33): App inspire-c98-c104w37, installer job 116711945749918 and its runs, workspace folder c98c104w37, walk folders under /Workspace/Users/<me>/walks/c104w37r1s_*.
WAITING 901390079113116 my-adp when TERMINATED: export results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w37r1s_20261218T215923Z, confirm wizard skipped and asset hash = build on the smoke result at both viewports, then walk REQ-466/467 and check REQ-498 layout, D-33 cleanup
