# h213 result (REQ-213)

Step 1: origin/dev already satisfied the row at e9bb5490d: devp04r6 scored REQ-213 PASS on my-aws runs 1028482964330560, 9554606227377, 720050547510277 (every file the ledger names: v120, v172, rc13, v218, v219, v168, v161 green in 16624 passed; remaining reds are env or the decided-test conflict, not named by the row). No earlier wkx3r1/2/3 result mentions REQ-213.
dev has since moved (214 files, inspire_lib.py among them), so the proof is re-taken at the current head 32288d39c38362824adf97eba2adbcff8f785cd3: one py run on my-aws over the files the row names plus a06 thin notebooks and v166 (no node suites, REQ-1471 hold respected).
Not walkable in the UI (Python suite failures): proof is the test run. D-33: no App, job or schema created.

REQ-213 NOT-WALKABLE 32288d39c pending run 1023310156891016 (my-aws, py, v120 v172 rc13 v218 v219 v168 v161 a06 v166)
Not being worked on: node suites (REQ-1471), psycopg-chain files (REQ-1460), the rc3/v230 vs p73 ruling.

REQ-213 PASS 32288d39c run 1023310156891016 (my-aws, py, TERMINATED:SUCCESS, 3609 passed, 49 skipped, 0 failed, 0 errors; files v120 v172 rc13 v218 v219 v168 v161 a06 v166). Skips are not itemized in the captured output. NOT-WALKABLE in the UI; the test run is the proof. D-33: no App, job or schema created.
DONE 5c92b10cf
