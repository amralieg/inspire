# q524 result (REQ-524)
Step 1: origin/dev already satisfies REQ-524: fail-first tests 51b41033d, fix 4564a0253 (merged 90136e666), dist rebuild 9619dc915 (ancestor of origin/dev 92c9a45ed). Test: app/frontend/test/ui/req523_524.ui.test.mjs (not re-run locally: no node_modules; serverless run is the proof). Later rows (REQ-631) supersede the colour: value box red fill, score box blue fill, pill inside the value box.
Install: dry-run release v1.6.2-rc.9 from 92c9a45ed, installer run 1090770023783935 SUCCESS, scratch App inspire-c98-q524 on my-aws.
Walk: app/scripts/live_walk/walk524.mjs (demo showcase kinds-retail, Review, first row, side panel), walk run 175148923485013 SUCCESS, results folder q524_20261218T160209Z. Served asset hash vs build was NOT separately checked.
Evidence: value box fill rgba(255,54,33,0.08), score box rgba(59,130,246,0.1) (different); pill inside the value box with 40px to the bottom border at 1440x900 and 1280x800; 0 console errors, 0 page errors, 0 bad responses; shots REQ-524_desktop.png and REQ-524_laptop.png (in the workspace results folder, not committed).
D-33 cleanup: App inspire-c98-q524 deleted (status unavailable afterwards), workspace folder c98q524 deleted, no jobs left matching q524. Not deleted: installer schema in the amr_ali_cat catalog (not located, listed here).
REQ-524 PASS-1440x900 92c9a45ed walk run 175148923485013
REQ-524 PASS-1280x800 92c9a45ed walk run 175148923485013
DONE acfb616f4
