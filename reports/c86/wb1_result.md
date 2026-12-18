wb1 (branch scratch/c98_wb1 from origin/dev c9bb11549)
Setup: scratch App inspire-c98-w528 on my-adp already serves the dev build: its frontend/dist/index.html references assets/index-CA-O_bUK.js and assets/index-BHxzpTyg.css, identical to origin/dev app/frontend/dist. No install needed.
Fixture: 35 tables of one schema of an existing catalog on my-adp (catalog grants SELECT and USE_SCHEMA to the App SP); no catalog created.
REQ-617 (1280x800) WAITING leg (a): walk run 314403164532088 (journey.mjs --phase start --vp laptop, results folder /Workspace/Users/amr.ali@databricks.com/walks/wb1_20261218T092351Z)
REQ-528b WAITING leg (b): needs the discovery launched by the run above to finish
WAITING 314403164532088 my-adp export the results folder, read W09_launch/M01_monitor rows and monitor_text.txt (REQ-617 row), then when discovery ends walk Build MVP storage step at desktop and laptop with mvp.mjs --no-start, then D-33 cleanup
