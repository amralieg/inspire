# g070cr11 result (continues g070cr5 .. g070c) (REQ-070, dev fully green)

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

g070cr1 (CI run 50503093849 on 628595af3, read): installer, python 10/10, frontend unit 6/6, app_shell 4/4, browser 2/4 and 3/4 green; browser 1/4 and 4/4 cancelled after the backend job failed; backend node suite red with 3 tests; leak scan red (named above).
- req593ReadableTables (REQ-593d/593e): sanitizeInspireNotebookJobParams threw "Business Name is required" (REQ-1478 made 00_business_name mandatory); fixture now carries it, assertion untouched. Failed in CI run 50503093849, passes locally (2/2). Closing grep: all 13 test files calling sanitizeInspireNotebookJobParams run locally; the only red ones fail on "Cannot find module 'express'" (no node_modules in this clone), not on this class.
- repoRoot (2 tests): red only because this scratch branch carries reports/ (builder result files); dev never receives reports/, so the coordinator merges the code commits, not reports/. Not a product defect.
REQ-070 FIXED fc65cc2cb the three backend reds of run 50503093849 are explained: one fixture fixed, two are the reports/ folder of this branch.
CI proof: GitHub CI run 50512174510 on fc65cc2cb (workflow_dispatch, branch scratch/c98_g070cr1). No serverless run submitted (node hold). D-33: nothing created.


g070cr2: read run 50512174510 (fc65cc2cb). Green: installer, python 10/10, frontend unit 6/6, app_shell 4/4, browser 2/4 and 3/4. Backend node suite red only on the 2 repoRoot tests (the reports/ folder of this branch). Browser 1/4 and 4/4 were cancelled by the backend failure, not failed. Leak scan: the diff against dev has 1 hit, the g070cr1 result text quoting the scanner summary; the other 52 and 17 hits are dev against main, not from this branch. Release gate failed only as a dependent of those.
No product defect found, no code change. CI proof without reports/: branch scratch/c98_g070cr2code (3cd0d465c, identical code, reports/ removed), GitHub CI run 50523310455 (workflow_dispatch). No serverless run submitted (node hold). D-33: nothing created.

g070cr3: run 50512174510 is read (above, by g070cr2). Run 50523310455 (GitHub CI, code-only branch scratch/c98_g070cr2code, 3cd0d465c) was still queued with no job started when read; no result to judge yet. No code change, no serverless run submitted (node hold), no App created. D-33: nothing created.

g070cr4: read GitHub CI run 50523310455 (code-only branch scratch/c98_g070cr2code, 3cd0d465c). Green: backend node suite (the two repoRoot tests are now green without reports/), installer, python 10/10, frontend unit 6/6, app_shell 4/4, browser 2/4 and 3/4. Red: browser 4/4, browser 1/4 cancelled, leak scan (named above, not worked), release gate (dependent).
- GR-5 1 (c29RunCard.ui.test.mjs:292, browser 4/4): the test expects the value box of a deferred run to contain "deferred"; REQ-096 (DONE, e57b7bba6, walked live) made every waiting run's value box show a "Not calculated" badge, the run state living in its own badge. Deterministic, not a load flake (g070cr3 called it a flake: wrong). Two decided items conflict; the fix is a one-word change of an expected value in a decided test, which this brief forbids me to make. Recommended decision for the coordinator (D-70-4): expect "Not calculated" in the value box; [data-run-status]="deferred" is already asserted two lines earlier.
- REQ-806 w63Scale600 (browser 4/4): a task ran 1836 ms against the 1000 ms limit on the 6x CPU throttle (other tasks 280-525 ms); a load outlier on a shared runner; passed locally.
- browser 1/4: cancelled; the log shows REQ-003 (c65wk1_REQ-003.ui.test.mjs) failed at 18:56Z before the cancel, error text not logged. Failed jobs rerun to read it.
No serverless run submitted (node hold). D-33: nothing created.

g070cr5: read run 50523310455 attempt 2 (code-only branch, 3cd0d465c). Green: backend node suite, installer, python 10/10, frontend unit 6/6, app_shell 4/4, browser 2/4 and 3/4. Red or cancelled:
- browser 1/4: cancelled at exactly 30 min (20:29:49Z to 21:00:02Z, "The operation was canceled", job timeout-minutes 30), 0 failing tests, still running tests at the cut. Browser 2/4 and 3/4 take 16-18 min, so shard 1/4 and 4/4 are over the limit: root cause is the limit, not a test (the REQ-003 failure of attempt 1 did not repeat).
- browser 4/4: cancelled at the same 30 min limit; two failures logged before it: GR-5 1 (needs D-70-4, a decided expected value; not changed) and REQ-806 w63Scale600 (CPU-throttle timing outlier, passed locally).
Fix: ci.yml browser suite timeout-minutes 30 -> 45, commit 90d80b260 on code-only branch scratch/c98_g070cr5code (code of cr2code plus this one line, no reports/). No test can fail first on a workflow limit; the proof is the CI run. No serverless run submitted (node hold). D-33: nothing created.

g070cr6: read GitHub CI run 50539910509 (code-only branch scratch/c98_g070cr5code, 90d80b260, 45 min limit). Green: installer, python 10/10, frontend unit 6/6, app_shell 4/4, backend node suite, browser 2/4 and 3/4. Browser 1/4 and 4/4 now finish (41 and 23 min), no longer cancelled by the limit. Red:
- browser 1/4: REQ-003 "body scrolls to the last chosen option at 1280x420" and REQ-003 "a note that lands in the footer" (row 34 px below the body bottom). Not a flake: reproduced locally under CPU load. Root cause (REQ-1454 fix 3b6f582ce was half wired): ImplementWizard returns a loading cover first, so bodyRef is null when the ResizeObserver effect first runs; its deps never changed, so the observer was never attached and the body only kept its bottom edge when some render happened to follow the footer note. Fix: the effect depends on `loading`, so it attaches to the real body. New test "the wizard body is watched for a height change once the use case has loaded" (c65wk1_REQ-003.ui.test.mjs) records ResizeObserver.observe targets: FAILS before (no connected [data-wizard-body] watched), PASSES after. Closing grep: bodyRef/ResizeObserver appear only in ImplementWizard.jsx (the one observer site). Fix commit 0c37b9438 on this branch, 150be16ff on code-only branch scratch/c98_g070cr6code (cr5code plus this fix, no reports/).
- browser 4/4: GR-5 1 (needs D-70-4, decided expected value, not changed) and REQ-806 w63Scale600 (1108 ms against 1000 ms on the 6x CPU throttle; other tasks 75-684 ms; load outlier, not changed).
- leak scan and release gate: leak scan is the named dev-vs-main hits (not worked), release gate depends on it.
Local: noCompanyNames passes, bundle-agent-notebook leaves no diff, notebook cmp ok. No serverless run submitted (node hold). D-33: no App, job, alert, dashboard or Genie space created.
CI proof: GitHub CI run 50549421505 on 150be16ff (workflow_dispatch, branch scratch/c98_g070cr6code).

g070cr7: read GitHub CI run 50549421505 on 150be16ff (code-only branch scratch/c98_g070cr6code, includes the REQ-003 observer fix). Green: installer, python, frontend unit, app_shell, backend node, browser 3/4. Red:
- browser 1/4: REQ-003 "body scrolls to the last chosen option" at 1280x800 (row y=681.75 vs body 154.75..648) and 1280x420 (row y=317.5 vs body 139.5..283.2). Still failing after the cr6 fix, so the late-footer-note explanation is not the whole cause. Locally (deps installed, 8 cores): 5/5 pass idle, and 5/5 on three runs under 16 busy loops. Not reproduced; under 40 busy loops plus 6 files in parallel the 1440x900 case times out (load artefact, not the CI failure).
- browser 2/4: req65005MonitorReview "type chips are icon cards" at 1280x800: plainChoices "5 options, 0 without icon, 5 under 56px tall" (chips use min-h-14 in ResultsPage.jsx:1962; all five measured under 56 px, so the page was probably measured mid-layout/stylesheet). Passes at 1440x900 in the same run. Not reproduced locally. First file to look at: app/frontend/test/ui/support/uiFlowProbe.js:48 and the idle() helper in uiSupport.mjs.
- browser 4/4: GR-5 1 (needs D-70-4, decided expected value, unchanged; reproduces locally under load as well) and REQ-806 w63Scale600 (1186 ms vs 1000 ms limit, CPU-throttle outlier).
- leak scan and release gate: named earlier, not worked.
No code change in this session. No serverless run submitted (node hold). D-33: no App, job, alert, dashboard or Genie space created; local node_modules installs only.
g070cr8: read run 50549421505 attempt 2 (150be16ff). browser 1/4 (REQ-003 at 1280x800 and 1280x420) and 2/4 (type chips) are now GREEN on the rerun: attempt-1 failures were load flakes, no code change for them. Remaining red: browser 4/4 and the leak scan (named, not worked).
- GR-5 1: unchanged, needs D-70-4 (decided expected value; not changed).
- REQ-806 w63Scale600: not a flake. Four CI runs measured a task of 1836, 1108, 1186 and 1762 ms against the 1000 ms limit (attempt 2: 631,557,70,704,1762,469,430). Root cause: ROW_STEP = 15 rows per fill-in task was sized on a fast machine (75 ms x 6); a shared CI runner makes each row about 4x dearer. Fix: ROW_STEP 15 -> 5 (UseCaseRow.jsx:23, one site; ResultsPage.jsx reads it for both the timer step and the chunk size; grep ROW_STEP shows no other literal). dist rebuilt (npm run build). Locally the test passes before and after (8-core machine), so no local fail-first exists; the proof is the CI run below.
- Local: noCompanyNames 11/11, notebook cmp ok, bundle-agent-notebook leaves no diff, w63Scale600 2/2.
D-33: no App, job, alert, dashboard or Genie space created; local npm installs only. No serverless run submitted.
REQ-070 FIXED 3269c723b (code-only branch scratch/c98_g070cr8code = g070cr6code + the ROW_STEP commit; source commit on scratch/c98_g070cr8). Open: browser 4/4 GR-5 1 (D-70-4), leak scan (named). CI proof: GitHub CI run 50560699607 on 3269c723b (workflow_dispatch).
WALK (later, 1440x900 and 1280x800): open Review of a 600 use case run, click Show all 600, wait 10 s: the page stays responsive, no task over 1 s.
CI 50560699607 on 3269c723b read: browser 1/4 failed REQ-003 1280x420 (row y=317.5 vs body 139.5..283.2); browser 4/4 failed REQ-806 (task 1075 ms on 6x CPU) and GR-5 1 (D-70-4, known); leak scan (known, named).
REQ-806 root cause: the fill-in cost was not per row. ResultsPage built one LightRows element per ROW_STEP rows (116 per step); a CPU profile of the 6x-slower fill-in put 1.6 s of 9 s in that flush (dev jsxDEV). Fix: light rows chunk on a fixed grid idx % LIGHT_CHUNK (50), 12 chunk elements. Local 6x tasks 390-500 ms -> 226-380 ms. Fail-first: test/req806LightRowOpens.test.mjs 'light rows are chunked on a fixed grid' fails before, passes after. Closing grep: 'ROW_STEP === 0) flush' in frontend/src = 0.
REQ-003 1280x420 root cause: test flake, not product. A debug run of the failing case ended at body 144 px, scrollTop 816, row inside (keepBottomEdge compensated); the test read the row box and the body box in two CDP calls and the footer note landed between them. Fix: both boxes in one page.evaluate, assertion, tolerances and expected values unchanged. D-70-5: Opus review APPROVE (alters no assertion, threshold or expected value). Reproduced pre-fix under 6-12 parallel copies (2 of 6 failed); post-fix 12 copies x 5 tests = 60/60 pass.
Local: noCompanyNames 11/11, notebook cmp ok, bundle-agent-notebook no diff, npm run build ok (dist committed), REQ-003 5/5, REQ-806 2/2, req806LightRowOpens 3/3.
D-33: no App, job, alert, dashboard or Genie space created; no serverless run submitted; local npm installs only.
REQ-070 FIXED 1fdcf082c (code-only branch scratch/c98_g070cr9code = g070cr8code + the REQ-806 chunk grid + REQ-003 atomic read; source commit 6d54eb5e4 on scratch/c98_g070cr9). Open: browser 4/4 GR-5 1 (D-70-4), leak scan (named). CI proof: GitHub CI run 50565801796 on 1fdcf082c (workflow_dispatch).
Note on g070cr6's REQ-003 diagnosis (stale observer, fix 150be16ff): REQ-003 1280x420 still failed on CI after it; the debug run here shows the product compensates and the test read was non-atomic. WALK (later, 1440x900 and 1280x800): Review of a 600 use case run, click Show all 600, wait 10 s, page stays responsive, no task over 1 s; implement wizard Review & build, scroll to the last chosen option, it stays inside the body.

g070cr10: read GitHub CI run 50565801796 on 1fdcf082c (code-only branch scratch/c98_g070cr9code). Red: backend node suite (4 tests: c43 zip budget 10613587 > 9500000, packaged-zip tests, ADM-ZIP Invalid filename), browser 1/4 (mainBundle "exactly one later file holds Turned into vibe"), browser 4/4 (GR-5 1 only, D-70-4, known; REQ-806 and REQ-003 are green), leak scan (known, named, not worked), release gate (dependent).
Root cause of the new reds: not product code. The code-only branch 1fdcf082c carried 106 files in app/frontend/dist/assets (old hashed chunks kept beside the new ones, two ImplementPage-*.js); the source commit 6d54eb5e4 has the 60 a clean build makes. Duplicate chunks pushed the zip estimate over budget and gave two holders of the Reported issues marker. Fix: rebuilt the code-only branch from the source branch (no reports/, 60 dist assets): scratch/c98_g070cr10code 5115ef1c6. No product or test change, so no new fail-first test (the existing c43 and mainBundle tests are the proof: both fail on 1fdcf082c's tree in CI, and pass locally here on the clean tree).
Local: noCompanyNames 11/11, notebook cmp ok, bundle-agent-notebook no diff.
D-33: no App, job, alert, dashboard or Genie space created; no serverless run submitted.
CI proof: GitHub CI run 50569699114 on 5115ef1c6 (workflow_dispatch, branch scratch/c98_g070cr10code).

g070cr11: read GitHub CI run 50569699114 on 5115ef1c6 (code-only branch scratch/c98_g070cr10code). Green: backend node suite, installer, python 10/10, frontend unit 6/6, app_shell 4/4, browser 3/4. Red or cancelled:
- browser 1/4: cancelled at 30 min 16 s (02:26:42Z to 02:56:58Z), no test failure logged. Root cause: the rebuild of the code-only branch in g070cr10 dropped the 45-minute limit of g070cr5 (90d80b260); ci.yml on cr10code had timeout-minutes 30 again. Fix: the same one-line change re-applied (def9a9255 on the source branch, 4d434e430 on scratch/c98_g070cr11code). No test can fail first on a workflow limit; the proof is the run.
- browser 2/4: req65005MonitorReview "type chips are icon cards" at 1280x800 only ("5 options, 0 without icon, 5 under 56px tall"; passes at 1440x900 in the same run). Same signature failed in g070cr7 attempt 1 and passed on rerun; chips use min-h-14 (ResultsPage.jsx:1965), so a measurement under load, not a product height. Not changed; rerun in the new run. First file if it repeats: app/frontend/test/ui/support/uiFlowProbe.js:48.
- browser 4/4: GR-5 1 only (c29RunCard.ui.test.mjs:292 expects "deferred", the box shows "Not calculated"): D-70-4, decided expected value, unchanged. REQ-806 and REQ-003 green.
- leak scan and release gate: named earlier, not worked.
No serverless run submitted (node hold). D-33: no App, job, alert, dashboard or Genie space created.
CI proof: GitHub CI run 50573688227 on 4d434e430 (workflow_dispatch, branch scratch/c98_g070cr11code).

g070cr12: read GitHub CI run 50573688227 on 4d434e430 (branch scratch/c98_g070cr11code). The run's recorded state TERMINATED:FAILED is the expected red set only:
- Green (all other jobs): backend node suite, installer, python unit 0-9/10, frontend unit 1-6/6, app_shell 1-4/4, frontend browser 1/4 (3:13:35Z to 3:55:33Z, 42 min, finished under the new 45 min limit), browser 2/4 (chips test green on rerun), browser 3/4.
- browser 4/4: 1 failed of 778 (776 pass, 1 skipped): GR-5 1 "running, deferred, cancelled and done rows each carry a status chip" at c29RunCard.ui.test.mjs:292 (expects "deferred", box shows "Not calculated"): D-70-4, decided expected value, unchanged.
- leak scan: step "leak scan against origin/main" fails with "LEAK_SCAN_PY secret is missing" (repo secret not configured; named, not worked). Release gate fails only as dependent (frontend, checks).
No product code or test changed in g070cr12. No serverless run submitted (node hold). D-33: no App, job, alert, dashboard or Genie space created; nothing to delete.
CI proof: GitHub CI run 50573688227 on 4d434e430.
DONE 4d434e430
