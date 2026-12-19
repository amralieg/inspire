# cr769 (REQ-769)
REQ-769 ON-DEV: fix 3871f7d04 / 17c99c875 (bulk value progress bar "n of N calculated" with growing total box) is an ancestor of origin/dev 4490d0130. app/frontend/test/valueBulk.test.mjs: 16 tests, 16 pass, 0 fail on dev (includes "REQ-769: three use cases finishing with 100, 250, 400 read 1 of 3 / 100, 2 of 3 / 350, 3 of 3 / 750"). Fail-first: the same test file against the tree before the fix (3871f7d04~1 src) fails 1/1 with SyntaxError, no export named runProgress.
No code change; no new test needed (the test already covers it). Live proof on record in the ledger row (wk766b 846a57c69, run 455318201426391, both viewports); not re-walked.
Created assets (D-33): none.
DONE 4490d0130
