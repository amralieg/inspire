# wk594i: REQ-594i live walk (value sum above 20M shown as the real sum)
- dev sha 65749d6aa: VALUE_DISPLAY_CAP and CASE_CEILING are not present in app/ (grep of the cap names and 20000000 shows no clamp in valueReview.js or frontend valueLedger.js); existing guard backend/test/r594_plausibility.test.js T-594-i-05/06.
- Walk assertion added: walk594.mjs reads the shown use-case value in the dialog and the portfolio total, compares each with the SQL SUM (valueShown.mjs); must-fail unit test with a re-planted 20M clamp: node --test scripts/live_walk/test/valueShown594i.test.mjs, 4 pass.
- Build: dry-run v1.6.2-rc.9 from the branch, scratch App inspire-c98-wk594i on my-gcp, installer run 686670929481548.
REQ-594i PENDING installer run 686670929481548 my-gcp, then discovery run, then walk
WAITING 686670929481548 my-gcp check installer SUCCESS, then journey.mjs --phase start on c98_inst1410g.c98_wk594i_src
