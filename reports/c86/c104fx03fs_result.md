# c104fx03fs (continuation of c104fx03f; no earlier branch existed, built from dev a02fed1a7)

REQ-765 test (c59_ft06a_req765_same_cuj.ui.test.mjs) NOT REPRODUCED. Passes locally: baseline run plus 6 repeat runs, 2 files in parallel at load 35 on 8 cores. CI failed it once, run on d136a95 ("same controls": a Dismiss button was in one render, not the other, the Next-best-build nudge). The next CI run (01c6a96) did not fail it; only app/docs/requirements/ledger.md changed between the two commits, so no code fix explains the pass. No product change made.
T-587-UI-08 (UI half) (d1Req587Shell.ui.test.mjs) NOT REPRODUCED. Same evidence: baseline plus 6 repeat runs pass. CI failure on d136a95 only: line 218 counted [data-run-row] as 0 right after the Review step appeared. Same later-run pass with no code change. No product change made.
Likely class: both tests sample the DOM once, right after a step appears, while async data (next-build nudge, run plan) may still be settling. Fixing that means changing the tests (not allowed) or a speculative product change with no failing repro; neither done.
Backend suite (from app/, node --test backend/test/*.test.js), no change made so before = after: 4780 tests, 4771 pass, 6 fail. The 6: two readable-table run tests (incl. REQ-418), the value-case goldens check and stale-golden check, "no text names a tab that no longer exists", and the installer Python test (one test of 419 s). All six are outside the two named tests and are not touched here.
Touched UI files: 17 pass, 0 fail before; no change so same after.
Lines added/removed: src 0/0, tests 0/0.
Created apps/jobs/schemas: none.

BLOCKED not reproducible: both named UI tests pass 7/7 locally and in the later CI run with no code change in between; the 6 backend failures are separate and need their own task
