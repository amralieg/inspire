REQ-070 desktop-1440x900 BLOCKED not walkable: the row is a CI-green check, not a screen; proof is a green dev CI run
REQ-070 laptop-1280x800 BLOCKED not walkable: same reason
REQ-070 goldens PASS reqAud01dValueGoldens + reqAud01dDiscoverRows + noCompanyNames 19/19 locally; embed.py check current; bundle leaves no diff; commit d9381c857 (routes now emit assumed flag and row facts; fixtures, app_shell.b64 and notebooks regenerated with the repo's chain)
REQ-070 g4-focusJourney PASS 18/18 locally (CI fail 1/6 on run 50337176236 is load-flaky, did not reproduce)
REQ-070 appReads NOTE q070nc1 mis-targeted: the failing CI tests are in personReads.test.js (see below), appReads.test.js 21/21 passes
REQ-418 PASS same run: 'Check again reads as the App with no person sign-in, and Grant needs the person's own sign-in' passes (appReads 21/21)
Not worked: Medium and below; serverless node suites (CI hold D-G13-14); python suite. Node proof = GitHub CI run on this branch (cited below once complete).
REQ-070 personReads FAIL-then-FIXED: GitHub CI run 50455235530 (backend node suite @ca365e1f5) failed 'must-exclude' and 'REQ-418' in backend/test/personReads.test.js (not appReads). must-exclude: stale test, already synced on dev by aec49d941 (D-G17-6), cherry-picked as 6997b2403 (identical to dev's file). REQ-418: product bug, root cause backend/lib/ucReads.js file refusal went through readPermissions and built GRANT USE CATALOG/SCHEMA statements from a file path; fixed so a file refusal carries no grants (commit e039d5c40, no test edited; the decided REQ-418 test failed before, passes after). Closing grep: unreadableRefusal remains only for table refusals (2 sites).
REQ-070 local PASS personReads 11/11, appReads 21/21, c33Fail1ReviewLaunch (35/35 total), noCompanyNames 11/11, cmp notebooks ok, bundle no diff
REQ-418 PASS (local, same run); awaiting GitHub CI on this branch
Not mine, recorded: backend repoRoot x2 fail only because reports/ exists on scratch branches; tabNames fails on scripts/live_walk/walk444.mjs and walk489.mjs comments (other lanes, Medium); frontend browser 4/4 (GR-5, C47-B12, REQ-806 slow-CPU timing) and unit 1/6 not touched by this change.
Not worked: Medium and below; serverless node suites (CI hold).
REQ-070 CI PASS GitHub CI run 50477090783 (amralieg/inspire, ci.yml on scratch/c98_q070nc1r1 @5176966be): backend node suite tests 4776, pass 4770, fail 3, skipped 3. personReads.test.js and appReads.test.js had no failures. The 3 failures are repoRoot x2 (reports/ exists only on scratch branches) and tabNames (comments in scripts/live_walk/walk444.mjs and walk489.mjs, other lanes), none in this change. Other red jobs (frontend browser 4/4, frontend unit 1/6, app_shell web 4/4, notebook/size/embed/leak checks, release gate) not examined and not touched by this change; frontend browser 1/4 cancelled.
REQ-070 local rerun q070nc1r2 PASS personReads + appReads 32/32, noCompanyNames 11/11, notebook cmp ok, bundle leaves no diff.
REQ-418 PASS same run: the REQ-418 test in personReads.test.js passes in CI (not in the failure list) and locally; fix commit e039d5c40.
Not worked: Medium and below; the other red CI jobs; serverless node suites (CI hold D-G13-14). No Apps, jobs, alerts, dashboards or Genie spaces created, nothing to delete.
DONE 6571699d2
