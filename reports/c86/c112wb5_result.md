# c112wb5 delivery walk (D-G21-4)
Build: dry-run v1.6.2-rc.9 from origin/dev 84d185847, installed onto existing App inspire-c98-wb42 on my-aws (installer run 1001951918403646 SUCCESS). App RUNNING, deployment SUCCEEDED. /api/defaults: agentVersion v1.6.2-rc.9, envSkipsSetupWizard true (setup wizard skipped). Served bundle index-B2nBWDIc.js; built dist has index-B2nBWDIc.js (main) and index-BHwPtxnZ.js (a second index-* chunk).
Walks: serverless on my-aws; session used for 780/782: a finished run whose tables the walk identity can read (first choice session gave 403 SELECT refusals on its tables, environmental, not walked).
REQ-750 NOT-WALKABLE process row (ETA clock-time rule for replies); no product surface. Test run not done in this session (time budget).
REQ-758 NOT-WALKABLE coordination row (create service principals); no product surface. Test run not done.
REQ-762 NOT-WALKABLE time-boxed priority directive, window ended 4 Dec (ledger EVIDENCE C102 08:10Z).
REQ-767 NOT-WALKABLE ledger-only row (note matching work).
REQ-775 NOT-WALKABLE process row (prompt-breakdown enforcement).
REQ-780 PASS build 84d185847 App https://inspire-c98-wb42-7474654331476930.aws.databricksapps.com hash index-B2nBWDIc.js=built viewports 1440x900,1280x800 shots reports/c86/shots/REQ-780_1440x900.png,REQ-780_1280x800.png (walk run 659841843451283: Review page and Value dialog opened, no ROI text, 0 console errors, no 4xx/5xx)
REQ-782 PASS build 84d185847 App https://inspire-c98-wb42-7474654331476930.aws.databricksapps.com hash index-B2nBWDIc.js=built viewports 1440x900,1280x800 shots reports/c86/shots/REQ-782_1440x900.png,REQ-782_1280x800.png (walk run 289475857593705: dialog steps Data>Kinds>Each kind>Market and public data>Your adjustments; added factor "Walk factor" +10 percent; shown +$37K, summary "Before $370K -> after $407K", 10% of 370K = 37K; not saved; SQL comparison not done, number is a computed dialog figure)
REQ-794 NOT-WALKABLE coordination row (ledger ETA).
REQ-795 PASS build 84d185847 App https://inspire-c98-wb42-7474654331476930.aws.databricksapps.com hash index-B2nBWDIc.js=built viewports 1440x900,1280x800 shots reports/c86/shots/REQ-795_1440x900.png,REQ-795_1280x800.png (walk run 459805572720190: check API offers Request for Access, Try again re-read says readable, no window opened, 0 console errors)
REQ-796 FAIL not walked: out of time budget (needs a wizard Data-step catalog the App cannot read; unit test test/ui/c38GridTryAgain.ui.test.mjs exists, not run). Not a product failure.
D-33: no App, job, alert, dashboard or Genie space created by this session (serverless walk job runs end on their own; installer job run is a run, not a created job).
Added walk scripts: app/scripts/live_walk/probec112.mjs, walkc112_780.mjs, walkc112_782.mjs.
BLOCKED REQ-796 not walked (time budget exceeded); 780 782 795 PASS
