# c104fx01c2r2 result (continuation of c104fx01c2r1) (REQ-418, REQ-803, REQ-1389)

Carry-over: the Setup sign-in refusal test is a load-dependent flake (launchReads.ui.test.mjs:88-93) that also fails on dev under load; no backend cause.
Prior run 50477815627 (head 94975e5f3, failed overall): launchReads, personReads and req418NativeListing did NOT fail (no occurrence in the failed log).
Its reds were other tests: browser 2/4 = T-592-UI-01 (1 of 637, prompt-cache locator timeout); browser 3/4 = REQ-765 (1 of 659); backend node 4807 tests, 4793 pass, 11 fail (5 installer tests NameError COMPUTE_WAIT_MINUTES, plural(), parseExactJson, repoRoot x2, demo-walk routes, removed-tab).
Root cause of the stale reds: the branch was behind dev. COMPUTE_WAIT_MINUTES is defined on current dev (app/installer/inspire_setup.py:1372).
Fix: merged current origin/dev (032ed6416) into the branch; the tree now equals dev plus reports/c86 only. Lines added/removed src 0/0, tests 0/0.

REQ-1389 PENDING GitHub CI of the re-merged branch: browser suite launchReads must pass (it passed in run 50477815627)
REQ-418 PENDING GitHub CI of the re-merged branch: backend suite personReads and req418NativeListing must pass (no failure in run 50477815627)
WAITING 50489352424 github-ci next: when the run finishes read frontend browser suite 2/4 (launchReads) and backend node suite (personReads, req418NativeListing); if both pass record REQ-1389 and REQ-418 PASS with raw counts; any other red that also fails on the dev run for the same head is dev baseline, record it as such
