# q649 result (REQ-649)
Step 1: origin/dev f039e503e already satisfies the row. Test app/frontend/test/ui/req649SameSteps.ui.test.mjs landed in 600fef800 (9bceb54d2); earlier fixes b8c8af574, 81602faa f, 4f071cfd4.
It renders Links and Domains after "let me choose" and "let Inspire find" with the same tables and asserts identical DOM (plus a non-empty must-keep check).
Evidence: local run of that one file on the Arclet at f039e503e: 2 tests, 2 pass, 0 fail (links 7.4s, domains 20.3s). Not a serverless or GitHub CI run: the CI hold is on and the GitHub CI runs for dev were cancelled or queued.
Step 3: the acceptance check is a DOM-diff test, not a UI walk, so no scratch App was installed. Nothing created, nothing to delete (D-33). No code change, no fix-first test needed.

REQ-649 NOT-WALKABLE f039e503e dev already has the fix and test (600fef800); req649SameSteps.ui.test.mjs 2/2 pass locally at f039e503e
DONE f039e503e
