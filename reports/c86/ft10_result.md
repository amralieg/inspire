# ft10 result (branch scratch/c98_ft10, base origin/dev e098fb28f)
Local proof only; no live walk (a later walk builder does that). Original lane SHAs in the ledger are not ancestors of dev (squashed/re-landed); the code and tests are on dev.
REQ-RUN-1 ON-DEV code+tests on dev (first test commit 3133ff7dc, abe9418a3 latest); backend runsArchive.test.js "RUN-1" + frontend ui/c52RunsStates.ui.test.mjs 5/5 PASS (state labels, archived hidden unless include=archived)
REQ-RUN-2 ON-DEV backend runsArchive.test.js (archive/restore/delete, 409 for running/queued, assets list, ownership 404, route policy) with r8RunsQueue.test.js and d6RunPlans.test.js: 38/38 PASS; UI c52RunsStates 5/5 PASS
REQ-RUN-3 ON-DEV RunPane/SidePane (bc036f620); ui/runPane.ui.test.mjs 6/6 PASS, sidePane.test.mjs 2/2 PASS (clamp 360 to 70%, persistence), backend saved_cost test (tables x 2h x 100 minus LLM+DBU) PASS in the 38
REQ-RUN-4 ON-DEV no regression: backend r8RunsQueue.test.js PASS (in the 38), ui/d6bRunsPage.ui.test.mjs 4/4 PASS, d6RunPlans.test.js PASS; existing tests unedited
REQ-INS-AMR-02 ON-DEV default schedule daily 06:00 UTC (implementWizard.js:1368), wizard offers off/daily/weekly; ins_amr02DefaultSchedule.test.mjs 2/2 PASS. Gap found: no test ran the zone into the job, so added test 587a0179e (agent/tests/unit/cron_single_source_test.py, 15/15 PASS: UTC default, chosen zone kept, both job-write sites read the spec zone); mutation of the notebook default to another zone turns 2 cases red
Gates: noCompanyNames 11/11 PASS; both notebook copies identical (cmp); bundle script leaves no diff (no agent source changed).
Not done: live walk of Runs page and wizard ("Daily 06:00 UTC" prefilled, built job schedule) left to the walk builder. No Apps, jobs, alerts, dashboards or Genie spaces created.
DONE 587a0179e
