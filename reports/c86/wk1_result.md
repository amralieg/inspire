# wk1 result (origin/dev e098fb28f, branch scratch/c98_wk1)
Setup: release built locally from dev (assets tar reused from the walkdev98 folder, same commit, pins checked by release.py), scratch App inspire-c98-wk1 on my-gcp. The App did not exist before, so no job of its service principal was running.
REQ-1223 BLOCKED not walked: the brief's row text is empty and REQ-1223 appears nowhere in the repo, its ledger or its history
REQ-1414 BLOCKED not walked: same, REQ-1414 appears nowhere in the repo, its ledger or its history
REQ-417 BLOCKED not walked yet: waiting for the install
REQ-472 BLOCKED not walked yet: waiting for the install
REQ-578 BLOCKED not walked yet: waiting for the install
Created (D-33, to delete before DONE): App inspire-c98-wk1; schema c98_wk1_inst in an existing catalog; workspace folder inspire-install-c98-wk1; walks folder (later); any dbx_inspire_ai_* job the walk creates.
Install run 139111631040412 TERMINATED SUCCESS; App RUNNING at inspire-c98-wk1 (my-gcp). Wizard-skipped proof and REQ-417/472/578 row definitions still to do (their ledger text is not in the repo; REQ-472 = value case-plan model calls, REQ-578 = Match Use Cases).
REQ-1396 PASS build v1.6.2 (dev e098fb28f) /#/generate-data 1440x900,1280x800 REQ-1396-DEMO-START_desktop.png REQ-1396-DEMO-START_laptop.png (click: fill name+description, Generate data; POST /api/demo-data/start 200 with steps generate_demo_data+inspire_discovery; walk run 336848819906611; no console errors, no 4xx/5xx). First attempt 576997858879373 FAILED 403: walk SP lacked CAN_MANAGE on the App; granted, rerun passed.
SETUP PASS wizard skipped: /api/defaults 200 envSkipsSetupWizard=true, URL /#/home, no wizard text, both viewports (walkwizskip.mjs, shots WK1-WIZARD-SKIPPED_*.png)
REQ-417 BLOCKED not walked: no row text in repo or brief; REQ-472 BLOCKED not walked: row text missing, out of time budget; REQ-578 BLOCKED not walked: row text missing, out of time budget
D-33 NOT DONE: still to delete App inspire-c98-wk1, schema c98_wk1_inst, workspace folders inspire-install-c98-wk1 and c98-wk1-walks, demo jobs 588782535959155 and 957379572826922 (runs cancelled), dbx_inspire_ai_* jobs
BLOCKED time budget exceeded (5057s of 1800s): REQ-1223/1414/417 have no row text; REQ-472/578 not walked; cleanup pending
