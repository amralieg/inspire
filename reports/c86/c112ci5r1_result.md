frontend browser suite 2/4 FIXED (sha below) cause Monitor read the run plans and Prompt cache line only once a session row existed; gate is now "not refused" (REQ-1392 kept), d16CacheView T-592-UI-01 passes with monitorSession 27/27 CI pending
frontend browser suite 4/4 FIXED (sha below) cause REQ-806 fill-in step of 15 rows ran 1.0-1.1 s on a 6x throttled shared runner; ROW_STEP 15 to 6, w63Scale600 passes locally CI pending
frontend browser suite 3/4 PENDING cause REQ-765 snapshot races the auto value run bar (Stop while running, Dismiss when done); passes on other CI runs, flips 1 in 3 locally, test not editable
frontend browser suite 2/4 PASS CI run 50569782351 on 08bf7b9fe (job success)
frontend browser suite 4/4 PASS CI run 50569782351 on 08bf7b9fe (job success)
frontend browser suite 3/4 FAIL CI run 50569782351: REQ-765 test/ui/c59_ft06a_req765_same_cuj.ui.test.mjs buttons differ (Dismiss vs Stop); root-causing
Browser 3/4 root cause: REQ-765 test snapshots the buttons of two page loads right after the first row paints; the auto value run bar (REQ-593/443) shows Stop while running and Dismiss once finished, and the run ends ~1.5 s after load, so a slow load lands in the other state. Reproduced locally (deepStrictEqual Stop vs none/Dismiss). First file: app/frontend/src/lib/valueBulkRun.jsx (BackgroundRunBar swap). Test not editable; no product-safe change found. Re-sampling on a fresh CI run.
WAITING 50574564262 github-ci read the three browser-suite jobs, then fill CI run id and SHA per row and write DONE
