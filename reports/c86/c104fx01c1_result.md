# c104fx01c1 result (continuation of c104fx01) (REQ-418, REQ-803, REQ-1389, CI fix)

Root cause: none in the backend. The failing test "with no sign-in the Setup page shows the sign-in refusal under the catalog picker" is a load-dependent flake that also fails on origin/dev.
- Test double: the UI test runs against the mock app in backend/test/support/implementApp.js, which answers the no-sign-in catalog read itself (401). The three changed files (sourceAccess.js, ucReads.js, server.js) are loaded but never reached by that route. SetupWizard.jsx is identical on dev and merge7.
- Repro, that one test alone, same machine under load (load avg ~11 on 8 cores), 6 runs each:
  - merge7: 5 pass, 1 fail (waitFor timeout 30 s)
  - dev:    4 pass, 2 fail (one waitFor timeout, one click timeout on "Continue": the exact CI signature)
- Whole file on merge7 run once: 6/6 pass.
- Race is in the test loop (launchReads.ui.test.mjs:88-93): after waitFor sees either [data-uc-why] or Continue, the step can re-render and the button vanishes, so click() waits 30 s. Test must not be edited (brief), so no fix is made.

Fix: none; no backend change, no new backend test (nothing fails before or passes after). Lines added/removed: src 0/0, tests 0/0.
Recommendation: treat this test as a dev-baseline flake; a fix belongs in the test (poll for why-or-Continue with a short click timeout) and needs Amr's approval to change a decided test.

Raw tail (merge7 whole file): tests 6, pass 6, fail 0.
Loop log: repo 5/6 pass, dev 4/6 pass.


REQ-1389 PENDING GitHub CI run of this branch (frontend browser suite shard 2/4 launchReads) not yet finished
REQ-418 PENDING GitHub CI run of this branch (backend node suite) not yet finished
WAITING 50455662905 github-ci next: when the run finishes read shard 2/4 (launchReads) and the backend suite; if shard 2/4 passes record REQ-1389 and REQ-418 PASS with raw counts; if it fails again on a run where dev also fails, record BLOCKED-DECIDED (test race at launchReads.ui.test.mjs:88-93)
