# WS-CUJ-C failemail (C47-CUJ-C-F14, D-AMR-03)

Id | Item | Branch | SHA | Status | Evidence
---|---|---|---|---|---
C47-OPS-03 | prefill/spec/inspire_lib empty = no subscriber | integ32 (already 735080e2d) | 7958f3bf | DONE upstream, no change here | backend test implementWizard.test.js:581, python test_schedule_without_failure_emails_subscribes_nobody
C47-CUJ-C-F14 | summary "Failure emails: none (no one is emailed)", label "leave empty to email no one" | lane/c47_cujc_failemail | c13e2ad4d89dc6d87b68eb7c697918023ea1f644 | LOCAL, tests green | below

Failfirst branch lane/c47_cujc_failemail_failfirst 46585d97cd (tests only).
Fail-before (run 590056589905894, implementSettings.ui.test.mjs): FAILED, 2 fail: "failure emails start empty and the summary says no one is emailed..." and "every list field keeps the comma or new line..." (label).
Pass-after (run 236781168468724, same file at c13e2ad4d8): SUCCESS.
Neighbour wizardOneDecision.ui.test.mjs at tip (run 78368768840398): SUCCESS.
implement.ui.test.mjs (runs 261762872522223 ff, 428801107814003 tip): the same 2 failures both (pre-existing, unrelated: "a build that failed the same way twice...", "with no Databricks AI route...").
backend (tip run 65707509746195 vs base 7958f3bf run 736641118285716): 20 failing names each, diff empty, 0 new failures. Python not changed, not run.
Decided test updates: implement.ui.test.mjs:154 was deepEqual(failure_emails,[OWNER]) now []; implementSettings label was 'default: the decision owner' now 'leave empty to email no one'.
