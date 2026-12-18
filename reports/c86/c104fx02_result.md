# c104fx02: Setup sign-in refusal UI test flake

Test: "with no sign-in the Setup page shows the sign-in refusal under the catalog picker" (launchReads.ui.test.mjs). Waiting logic only; no assertion, expected text, threshold or value changed (the final NO_PERSON_TOKEN waitFor and the pageErrors deepEqual are untouched).

Root cause: the loop did waitFor(refusal or Continue) then an unconditional click() with the default 30 s timeout. Under load the step re-renders between the two, so either the waitFor or the click sat 30 s and failed.
Fix: poll (25 s deadline) until the refusal is present; each pass clicks Continue with a 1.5 s timeout, swallows a miss, and re-checks.

Before (origin/dev, 2 copies in parallel x 6): 7 pass / 5 fail of 12; every failure was this test (waitFor 30 s x3, click 30 s x2 and a 20 s wait).
After (same load, 2 x 6): 12 pass / 0 fail of 12.
Checks: noCompanyNames 11 pass 0 fail; agent notebook cmp ok; bundle script leaves no diff.
Diff: 1 file, +7 / -5 lines (test only, no src). Opus review per D-C104-1 is pending (coordinator).
No Apps, jobs, alerts, dashboards or Genie spaces created.

DONE a87b176fb
