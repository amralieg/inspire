# q432 result (REQ-432)

REQ-432 FIXED-ON-DEV 92c9a45ed origin/dev already carries the feature: commits b43f0b5f7 (value per year on the card, Calculate dialog sharing the wizard's Value at stake questions, estimate endpoint), 17564b9ef (fail-first tests), 698c57504, 5b10dbcf6, aac7bb5f6, e1bda7ba9, 612f43ff3, 020657e9c; all reachable from origin/dev. No new code on this branch. Local: valueYearly.test.js passes; valueYearlyRoutes.test.js not run locally (no npm install on this worker; CI on serverless runs it).
Live proof: PENDING. Build v1.6.2-rc.9 (dry-run release from 92c9a45ed, built on inspire-w12) installing as scratch App inspire-c98-q432 on my-gcp, catalog c98_wkmvp2_inst, workspace folder /Users/amr.ali@databricks.com/c98q432/v1.6.2-rc.9. Installer run 267035399301437.
Resources to delete at the end (D-33): App inspire-c98-q432, installer job and any job/schema it creates.
Not worked on: walk at 1440x900 and 1280x800 (waits on the install).
WAITING 267035399301437 my-gcp when the installer run ends SUCCESS: run verify (rc_install verify, same INSPIRE_RC_SETTINGS=~/rcset_q432.json, venv ~/c98w/q432/venv), confirm served asset hash = build, walk the card value line (verb / number (estimated) / per year) and the Calculate button dialog at 1440x900 and 1280x800 with a screenshot each, then delete the App per D-33
