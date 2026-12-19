# hw21br1 result (branch scratch/c98_hw21br1, continues hw21b, base origin/dev febd13410)
Build: dry-run v1.6.2-rc.9 of febd13410 (built asset index-DCl4bUAC.js), installed on existing App inspire-c98-c104w89r3 (my-gcp), installer run 391266411208780 SUCCESS, App RUNNING.
REQ-599 WALK SUBMITTED run 37892782602111 (my-gcp, walk599.mjs, results /Workspace/Users/amr.ali@databricks.com/walks/hw21b599_20261219T170859Z)
REQ-563 NOT-WALKED yet
REQ-564 NOT-WALKED yet
REQ-566 NOT-WALKED yet
REQ-580 NOT-WALKED yet
hw21br1 run 37892782602111 FAIL root cause: walker bug, walk599.mjs opened the read-only demo, which renders no selection checkboxes (ResultsPage.jsx bulkOn = !showcase), so locator.check timed out at 60s. Fixed in 981e782c7 (walker needs --session, route /#/review/<id>, test in test/walk599.test.mjs).
REQ-599 WALK RESUBMITTED run 377435465920398 (my-gcp, walk599.mjs --session 1797627776093849655, results /Workspace/Users/amr.ali@databricks.com/walks/hw21br1_20261219T172956Z)
Side effect: GRANT SELECT on __inspire_session and __inspire_usecases (amrali_wwi._inspire, my-gcp) to the runner, to find a finished session. No App, job or alert created by this session besides the walk job run.
REQ-563 NOT-WALKED yet
REQ-564 NOT-WALKED yet
REQ-566 NOT-WALKED yet
REQ-580 NOT-WALKED yet
WAITING 377435465920398 my-gcp read the REQ-599 walk results, then walk REQ-563/564/566 docs (journey_docs.mjs --session 1797627776093849655) and REQ-580
