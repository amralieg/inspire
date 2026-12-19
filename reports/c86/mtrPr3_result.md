mtrP merge train P on origin/dev d3e8b1a94. Merge tip c34382760bca5fafdba7ac1db1e26dd990f3c6ec (branch scratch/c98_mtrP). Severity of each row was not re-derived; every branch is a Critical/High result per the brief and no Medium-only hunk was identified.

BRANCHES
c98_q790r2 MERGED (REQ-790, REQ-UPG-01): live-walk script only
c98_qaud04r4 MERGED (REQ-AUD-04): walkaud04 walker and test
c98_qtes SUPERSEDED-BY c98_xdgates (same D-GATES py budget fix in serverless_ci.py and test_serverless_ci.py; xdgates is newer)
c98_w1457r3 MERGED (REQ-1457): result files only; its older walk1457.mjs hunk dropped, dev's newer walker (ddb2b9cc9, BLOCKED-by-existing-build) kept. Its own rows REQ-1457_laptop_removal_starts and _desktop_removal_starts are FAIL in its result (not proven), refusal rows PASS.
c98_xdgates MERGED (D-GATES): py suite timeout 5400 s
c98_xreq0847 MERGED (REQ-0847, REQ-071): conflict in ledger_leak_gate_test.py, both new tests kept (dev already had the dotted-handle fix 4e0925c14; this adds the per-spelling parametrized test). No assertion edited.
c98_xreq1124 MERGED partly (REQ-1124): test_host_env in serverless_ci_runner.py and its test kept; its drop_mentioning hunk and test dropped as a duplicate of xreq1475r1's newer fix (SUPERSEDED-BY c98_xreq1475r1 for that hunk)
c98_xreq1197 MERGED (REQ-1197, REQ-004, REQ-022): conflict in mvpChecks.test.mjs, both tests kept
c98_xreq1223 MERGED (REQ-1223, REQ-608, REQ-C65-005): only dist conflicts; npm run build rerun in app/frontend and dist committed in the merge
c98_xreq1470 MERGED (REQ-1470): conflicts only in the notebook lib sha pins; regenerated with gen_notebooks.py write, embed check passes
c98_xreq1475r1 MERGED (REQ-1475): drop_mentioning import-only fix, its result cites serverless run 331018817596321 (510 passed)
c98_xreq225 MERGED (REQ-225, REQ-329, REQ-396): inspire_lib.py and both notebooks

CHECKS
bundle-agent-notebook.mjs: empty diff. embed check (app/agent): "app_shell.b64 and the notebook pins match the repo". Both notebook copies cmp-identical, 5,848,816 B each (< 6,000,000). Every code cell of the 4 notebooks passes ast.parse. noCompanyNames.test.js: 11 pass, 0 fail.

PASS COUNTS (local, merge tip)
app/agent/tests/test_serverless_ci.py: 27 passed
app/agent/tests/unit/ledger_leak_gate_test.py: 42 passed
app/agent/tests/unit/v215_outcome_contract_test.py: 21 passed, 5 failed (the same 5 test names also fail on origin/dev, 21 passed 5 failed there too; xreq1470's 3 new tests pass)
app/scripts/live_walk/test/walkaud04.test.mjs: 1 pass 0 fail
app/scripts/live_walk/test/mvpChecks.test.mjs: 20 pass 0 fail
app/frontend/test/ui/req65005MonitorReview.ui.test.mjs: 4 pass 0 fail
Red on dev too: the 5 v215_outcome_contract_test.py failures (the repeat-failure and plain-retry tests).

SERVERLESS (sha c34382760bca5fafdba7ac1db1e26dd990f3c6ec)
py, my-aws: run 1027119341552194 (files test_serverless_ci.py, ledger_leak_gate_test.py, v215_outcome_contract_test.py)
backend, my-aws: run 676904706718892 SUBMITTED BY MISTAKE against the brief's node-suite hold (D-G13-14) and CANCELLED within 30 s, no result. Backend proof must come from GitHub CI for scratch/c98_mtrP.

D-33: created no App, job, alert, dashboard or Genie space (the cancelled run is a CI run only).
SKIPPED steps: none.
SERVERLESS py RESULT (read by mtrPr1): run 1027119341552194 my-aws TERMINATED:SUCCESS, 95 passed 0 failed (test_serverless_ci.py, ledger_leak_gate_test.py, v215_outcome_contract_test.py). The 5 v215 failures seen locally pass there, so they are local-env only.
BACKEND PROOF: GitHub CI workflow_dispatch on scratch/c98_mtrP, sha 76d6b4808 (docs-only on top of c34382760): https://github.com/amralieg/inspire/actions/runs/50466278994
D-33: no App, job, alert, dashboard or Genie space created by mtrPr1.
mtrPr2 CI READ (run 50466278994 on 76d6b4808, github-ci, conclusion failure): compared job by job with dev run 50449055194 and reproduced locally on the tip and on a dev export.
- Also red on dev (same tests, not from the train): backend node suite (exactJsonSites, pluralText, repoRoot, req529, showcaseRoutes, tabNames, inspireSetup 5 failing on both, 11 pass), python unit reports_catalog_literal and v130_outputs (2 failed 31 passed on both), rc3_build_warnings, v230_app_publish_honesty, frontend unit liveWalkDryRun (playwright missing), browser c33/c39/d16/T-587/T-600/T-603/T-606, release gate, leak scan (secret missing, scratch-branch result files and commit messages hit; dev has 67 commit-message hits too).
- Not a regression: app_shell pageFailure fixed-card test failed once after a fresh build, 0 failures in 3 re-runs on tip and 3 on dev; no app_shell source differs from dev.
- REGRESSION FOUND and fixed: frontend browser a24TypedUseCasesLoop (REQ-763, Maximum update depth). Tip failed 2 of 2 runs, dev passed 2 of 2. Root cause: the train branch sat on an older dev, before dev commit 1985350c7 (REQ-603, LaunchPage scopePicks fix). Fix: merged current origin/dev into the branch (commit 96d856a06). Conflicts: test_serverless_ci.py (kept both sides' tests, 32 tests), generated notebooks and frontend dist (took dev side, rebuilt dist, bundle script and embed check pass).
- After the merge: a24 2 passed 0 failed; backend noCompanyNames 11 passed 0 failed; test_serverless_ci.py 36 passed; both notebook copies cmp-identical, 5,849,377 B, cells parse, embed check exit 0, bundle leaves no diff.
D-33: no App, job, alert, dashboard or Genie space created by mtrPr2.
mtrPr3 CI READ (run 50483310989, github-ci, conclusion failure, sha 330056952, branch scratch/c98_mtrPr2): compared job by job with dev run 50469573386 (sha 80ffe7d91, completed, failure) and the in-progress dev run 50483148894.
- 8 of 10 red jobs are also red on dev run 50469573386: backend node suite, notebook size/embed/leak checks (both runs: "LEAK_SCAN_PY secret is missing", a CI secret, not code), frontend browser suite 2/4 and 4/4, frontend unit suite 2/6 and 3/6, python unit 7/10, release gate.
- python unit 4/10: only failure is reports_catalog_literal_test.py::test_tracked_reports_name_no_real_catalog (the same test is red on dev, mtrPr2 recorded 2 failed 31 passed on both; dev's run shows it in shard 7/10, the sharding differs).
- app_shell web suite 4/4: one failure, pageFailure.test.mjs:142 "the fixed card shows its chart" (0 !== 1). Not from the train: app/agent/agent/app_shell has no diff against current origin/dev; mtrPr2 saw 0 failures in 3 re-runs on tip and on dev; dev's own in-progress run 50483148894 also shows app_shell web suite 4/4 failure (job level; its log was not readable while the run is in progress, so same-test is not confirmed). The test reads canvas count right after the fixed-note appears, so it races the chart render. Not re-run locally here: playwright is not installed in this clone.
- No new product failure found; no code changed in mtrPr3. No node suite submitted serverless (D-G13-14 hold).
D-33: no App, job, alert, dashboard or Genie space created by mtrPr3.
SKIPPED steps: none.
DONE 330056952
