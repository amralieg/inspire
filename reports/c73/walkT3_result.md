# walkT3 result (REQ-800), phase 1 (interim)
Build: dev 5583fc409 tip; my-aws App inspire-fw2-aws serves index-C2eAZrSE.js (Path is its own wizard step); my-adp App inspire-fw11-adp serves index-BMETRRNC.js (older build, path buttons on the Start step). 
GRANT my-adp: GRANT USE SCHEMA, SELECT on the walk data schema to the walk SP inspire_test_nonadmin (Unity Catalog grants API, accepted, that one schema only).
R-adp-J01..W08 PASS 1440x900 run 864190888973018 (start phase, 0 console errors, 0 4xx/5xx); W05..W07 403 /api/run/check gone after the grant.
R-adp-W09 FAIL product 403 GET /api/inspire/value/answers {"permissions":[],"unreadable":[]} "you did not launch it and you cannot read every table it covers" right after launch (session 1797255045415451489); unreadable list is empty, so the message is wrong or the launcher check fails for the walk SP (ISSUE Medium, unproven).
R-adp-M01 PASS Monitor 121 s.
R-aws-W01..W09 FAIL harness run 779606289787033: build C2eAZrSE has a separate Path step, harness clicked data-wiz-path on the Start step. Fixed in reports/c73/walkT3_journey.mjs (works on both layouts, adds --vp laptop). Relaunched run 938971670975813.
Running: aws start 938971670975813, adp review 483337540551597, adp start 1280x800 (no launch) 250635319437050.
Not worked on: my-uae, product code, vibe feature, uninstall.
