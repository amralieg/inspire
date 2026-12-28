# q648 result (REQ-648, Medium feature)
Step 1: origin/dev f039e503e already satisfies the row; no code change needed. Earlier landings: 3ded0b2b7 (Runs page Active/Deferred tabs, next best run), 10ead13af (next best run card), a25e3d0d9 (launch restamps plan_id).
- Review & start (app/frontend/src/components/startWizard/RunsPlanStep.jsx): one run per domain ranked by business fit; Select all / Deselect all / Select recommended; all selected by default; "Select at least one run to start." blocks start when none ticked (test T-648-01 in d5RunsPlanStep.ui.test.mjs); unticked runs show "Waits" and go to Deferred.
- Runs page (app/frontend/src/pages/RunsPage.jsx): Active and Deferred tabs; "Next best run: <domain>. <benefit>" line.
- Tests carrying REQ-648: d6bRunsPage, w75Runs648, r8RunsQueue, d5RunsPlanStep and others.
Step 3: live walk in progress: build v1.6.2-rc.8 (dry-run, from f039e503e), scratch App inspire-c98-q648 on my-gcp, catalog c98_wk8_data.
REQ-648 PASS-PENDING f039e503e (code on dev satisfies the row; live walk pending install)
Install: build v1.6.2-rc.8 dry-run from f039e503e; installer run 437676320937215 on my-gcp; scratch App inspire-c98-q648; catalog c98_wk8_data (schema c98_wk8_data._inspire); workspace folder /Users/amr.ali@databricks.com/c98q648. To delete at the end (D-33): the App, the installer job, that folder.
Walk plan: Review & start (Select all / Deselect all / none-selected blocks start / unticked go to Deferred) and Runs page (Active and Deferred tabs, Next best run line) at 1440x900 and 1280x800.
WAITING 437676320937215 my-gcp when the run succeeds: get the App URL from installer_out, check served asset hash, walk the rows, screenshot per viewport, then delete the App, job and folder
