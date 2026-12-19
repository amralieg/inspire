# yreq670 result

REQ-670 FIXED 327664c63 already on origin/dev: f13f73c84 removes "Filter rows by column" and its value pickers from the Implement data step (src -61); fail-first test cc249ead8 (frontend/test/ui/implementFilters.ui.test.mjs) is on dev. Closing grep "filter rows by" (case-insensitive) over app/ excluding node_modules/dist: only the two UI tests that assert absence, and the ledger. No UI site left. Local run on this branch (= origin/dev 327664c63): node --test frontend/test/ui/implementFilters.ui.test.mjs = 8 pass, 0 fail (exit 0). GitHub CI run not cited. Lines added/removed this branch: src 0/0, tests 0/0 (no code change).
REQ-670 NOT-WALKABLE the Implement data step opens only from a built MVP use case in a discovered session; a fresh scratch App has none, so a live walk needs full discovery plus an MVP build. Earlier q670 branch reached the same finding. No screenshots.
D-33: I created no App, job, alert, dashboard or Genie space. Left over from the earlier q670 builder (not mine, not deleted): scratch App inspire-c98-q670 and schema c98_q670_inst on my-aws; coordinator to delete.
Ledger row 1056 still says OPEN; coordinator to mark it done.

DONE 327664c63
