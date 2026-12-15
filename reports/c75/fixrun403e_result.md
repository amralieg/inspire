C77-RUN-GET-403-WALKSP code PASS-by-inspection, test UNPROVEN: WIP a06da6c15 reviewed; every run-now site records via recordLaunchOrStop.
Closing grep (jobs/run-now in app/backend, non-test): server.js:1210 (triggerInspireNotebookJob; calls recordLaunchOrStop at :1229), implementRoutes.js:3893 (implement re-run; recorded at :3907), lib/demoDataPipeline.js:321 (demo pipeline; recorded at :334). No runs/submit site exists.
Tests: launchRecordWrite.test.js cases (3) demo pipeline and (4) implement re-run added; (2a/2b) cover triggerInspireNotebookJob. Fail-before on origin/dev NOT shown.
node --test backend/test/launchRecordWrite.test.js hangs here with no output (even with --test-timeout=60000 and an outer timeout 90s); killed. Pre-push checks (noCompanyNames, notebook cmp, bundle) not run.
BLOCKED local test run hangs; run launchRecordWrite.test.js on serverless CI against scratch/c80_fixrun403e and on origin/dev for fail-before
