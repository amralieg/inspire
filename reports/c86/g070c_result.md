# g070c result (REQ-070, dev fully green)

Branch scratch/c98_g070c from origin/dev 56d14ea0e. REQ-070 is the "dev fully green" row; dev head cbd61fded and 56d14ea0e were red in GitHub CI (run 50490503240, 50495803960). Each red below was reproduced locally, fixed at its root cause, and closes with a test that failed before and passes after.

REQ-070 root causes fixed (all sites grepped):
- exactJsonSites: agentPublish.notebookInfo used JSON.parse (REQ-1437); now parseExactJson. Closing grep: exactJsonSites.test.js passes (it lists every JSON.parse site).
- tabNames: three walk comments said "Results page" (removed tab); now "Review page". Test passes.
- pluralText: two walk messages used "(s)"; reworded. Test passes.
- showcaseRoutes: probe104.mjs and walk433.mjs called routes that no longer exist (REQ-523); both orphan scripts removed (git rm, nothing references them). frontendPaths() shows /api/sessions, /api/history, /api/inspire/score-refine{,/undo} gone.
- inspireSetup (5 tests): the test's Python loader read only single-name assignments, so the tuple `DEPLOY_WAIT_MINUTES, COMPUTE_WAIT_MINUTES, ... = ...` (REQ-1262) never loaded: NameError. Loader now reads tuple targets. The sixth test's expected PATCH list gained the 3 REQ-1476 inspire_output calls. 16/16 pass.
- tableRelationships, inspireOwnIdentity: fixtures carry 00_business_name since REQ-1478 makes it mandatory; assertions untouched.
- saveButtonWhy: ValueEditPanel Save now names what is missing.
- req508Lint L6c: UseCaseRow reason uses text-caption (12px), not text-[11px].
- c47ValueMapPhoneLabels (page 23px wide at 390px): ValueTotalsPanel bar columns (run and all-runs, both sites) were flex-1 min-w-0 beside the total box and shrank to 7px; now min-w-[12rem], so they wrap below the box. Fails before (23px), passes after; 18 value-panel UI tests pass.
- d16CacheView T-592-UI-01: fixture mocked session null; REQ-1392/REQ-1400 read no ledger for a session the Monitor cannot open; fixture now returns an open session. 6/6 pass.
- test_serverless_ci (python 7/10): dropped_error kept only the last 1500 characters, so Python 3.14's long crash dump pushed "rc=-6 signal=SIGABRT" out; head is kept now. New assertion fails before (False), passes after (True).
- liveWalkDryRun (frontend unit 3/6, red after 260 s): walklib.mjs imported playwright at top level, which cannot resolve from app/scripts (walk529 test, ERR_MODULE_NOT_FOUND); now loaded inside launch(). walkRoutes also skips script-style walks without a spec export. Whole file: 568 pass, 0 fail locally (was 158 pass, 1 file-level fail).
- walkRoutes: walk095 route /#/ -> /#/start; walk350 (a removed-section deep link on purpose) carries removedDeepLink and walkRoutes skips it. 229/229 pass.

Decided-test edits (no assertion, threshold or expected value changed except the REQ-1476 list), Opus reviewed: D-70-1 (inspireSetup, tableRelationships, inspireOwnIdentity, test_serverless_ci) APPROVE; D-70-2 (d16CacheView) APPROVE; D-70-3 (walkRoutes opt-out, only walk350 sets it) APPROVE.

NOT fixed (named, not worked):
- Leak scan against origin/main (job "notebook, size, embed and leak checks"): 52 added-line hits and 17 long-number hits in dev vs main (my-adp ban-list strings in serverless_ci tests, 15-19 digit run ids in test comments, fixtures). The scanner rules are a repository secret I do not read; fixing blind risks breaking tests. Red on every recent dev run.
- app_shell pageFailure "a line the App fixed shows once": timing, passed in the next dev run 50495803960 job 4/4.
- w63Scale600 REQ-806 (1021 ms against a 1000 ms limit on a 6x CPU) and GR-5 1: pass locally, load flakes in CI.
- walk529 test needs the playwright package at app/ (not installed in this clone).

D-33: no App, job, alert, dashboard or Genie space created. Two files deleted by git rm (listed above).

REQ-070 FIXED 628595af3 dev reds reproduced and fixed above; NOT yet green end to end: leak scan against main stays red (named above), CI proof pending.
WALK (later walk, 1440x900 and 1280x800): open Review with a scored run, switch to Overview, confirm the Business value block (run and all-runs) shows its bar and legend below the total box with no horizontal scroll at 390px; open Value > Edit value (manual) with empty fields and confirm Save is disabled with the reason "Enter the number."; open a Review row and confirm the quality reason line is 12px.
CI proof: GitHub CI run 50503093849 on 628595af3 (branch scratch/c98_g070c). No serverless run submitted (node hold).
WAITING 50503093849 github-ci read the run's failed jobs; every job except the leak scan must be green, then write DONE 628595af3
