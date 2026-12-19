# v213 result (REQ-213)

Brief premise does not match the ledger. The REQ-213 row on origin/dev (56d14ea0e) is the Python-suite regression list (v120, v172, rc13, v218, v219, v168, v161). It has no UI acceptance check. The "Copy button clipboard text" and "scrollable statement box in the permission dialog" are REQ-300 (Copy copied garbage prose, BUILDING) and REQ-546 (merged, scrollable request dialog, DONE).

REQ-213 PASS 32288d39c my-aws py run 1023310156891016 (TERMINATED:SUCCESS, 3609 passed, 0 failed, 0 errors; files v120 v172 rc13 v218 v219 v168 v161 a06 v166), taken from h213r1 (reports/c86/h213r1_result.md on origin/dev history). No click walk: the row has no screen.
Dialog gap (Copy clipboard text, scrollable statement box): NOT walked here and NOT claimed for REQ-213. Recommend a walk brief under REQ-300, with REQ-546 for the scroll box, at 1440x900 and 1280x800.
No App installed, no screenshots, no code change, no test change. Run on current dev (56d14ea0e) not retaken.
Created assets: none (no App, job, alert, dashboard or Genie space). Nothing to delete.
Not being worked on: REQ-300 and REQ-546 dialog walk, node suites (REQ-1471 hold).

DONE d7e593b0f
