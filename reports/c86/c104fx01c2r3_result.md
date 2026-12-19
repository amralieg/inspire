# c104fx01c2r3 result (continuation of c104fx01c2r2) (REQ-418, REQ-803, REQ-1389)

Carry-over: the Setup sign-in refusal test is a load-dependent flake (launchReads.ui.test.mjs:88-93) that also fails on dev under load; no backend cause.
Prior run 50477815627 (head 94975e5f3, failed overall): launchReads, personReads and req418NativeListing did NOT fail (no occurrence in the failed log).
Its reds were other tests: browser 2/4 = T-592-UI-01 (1 of 637, prompt-cache locator timeout); browser 3/4 = REQ-765 (1 of 659); backend node 4807 tests, 4793 pass, 11 fail (5 installer tests NameError COMPUTE_WAIT_MINUTES, plural(), parseExactJson, repoRoot x2, demo-walk routes, removed-tab).
Root cause of the stale reds: the branch was behind dev. COMPUTE_WAIT_MINUTES is defined on current dev (app/installer/inspire_setup.py:1372).
Fix: merged current origin/dev (032ed6416) into the branch; the tree now equals dev plus reports/c86 only. Lines added/removed src 0/0, tests 0/0.

Run 50489352424 (github-ci, head 9909e1f86, app tree equals dev 032ed6416 plus reports only) finished red overall; read with a Haiku scout.
REQ-1389 PASS github-ci run 50489352424 head 9909e1f86: frontend browser suite 2/4 = 638 tests, 637 pass, 1 fail; the one fail is T-592-UI-01 (prompt-cache locator timeout), launchReads has no failure (0 matches in the failed log).
REQ-418 PASS github-ci run 50489352424 head 9909e1f86: backend node suite = 4809 tests, 4790 pass, 16 fail, 3 skipped; personReads and req418NativeListing have no failure (0 matches in the failed log).
Other reds (not this task, no app code differs from dev; NOT confirmed against a dev run for the same head because dev runs at that head were cancelled, dev run for newer head cbd61fded was still queued): backend 16 (parseExactJson, installer tracebacks, Business Name required x5, plural, repo root x2, demo-walk routes, removed-tab), browser 4/4 3 (GR-5, C47-B12, REQ-806), browser 3/4 REQ-765, unit 6/6 L6c, unit 3/6 liveWalkDryRun, unit 2/6 SaveButton, python 7/10 serverless_ci, leak scan. Treated as dev baseline pending that dev run.
Not worked on: the other reds above. Lines added/removed src 0/0, tests 0/0. Nothing created (no Apps, jobs, alerts, dashboards or Genie spaces).
DONE 9909e1f86
