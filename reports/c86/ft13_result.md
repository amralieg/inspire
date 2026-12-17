# ft13 result (branch scratch/c98_ft13, base origin/dev e098fb28f)
No code changed: every code row is already on dev and proven by a test run here. No App, job, alert, dashboard or Genie space was created (D-33: nothing to delete). No live walk (a later walk builder does that).

REQ-668 ON-DEV 49bf00075 (use case = one page), 9f2385e71, b552257be (domain separator page + one-page summary); test: node --test frontend/test/c33PdfFit.test.mjs frontend/test/c44PdfCat.test.mjs = 23 pass, 0 fail (REQ-668 cases: one page per use case, two pages per domain, long text still one page)
REQ-669 ON-DEV 2a17eb55f (build copies sample tables itself), cc4fe2722, b3f954480; test: node --test backend/test/preflightParity.test.js = 10 pass, 0 fail (no "copy with the SQL shown" / "cannot be shared with a build" for a readable sample)
REQ-670 ON-DEV f13f73c84 (Filter rows by column removed from the Implement data step), cc249ead8 (fail-first); test: node --test frontend/test/ui/implementFilters.ui.test.mjs = 8 pass, 0 fail (REQ-670 case asserts no control, no text, no Load values)
REQ-671 NOT-CODE: a coordinator process rule (an AMBER on an explicit Amr ask re-queues a builder the same day; same-path checks use DOM diff and timing). Its code-side half is REQ-604/REQ-600 dedupe, tracked separately; the hand-over table half is REQ-760-c27. Nothing for a builder to change.
REQ-700-c27 ON-DEV a8da2df4b (R6 signal-column gate readout; gate from REQ-413); tests: agent/tests/unit/req700c27_signal_readout_test.py + req413_table_coverage_test.py = 26 pass; node --test frontend/test/req700c27SignalGaps.test.mjs = 2 pass. Still never observed live: needs a walk on a build with a transaction-table source (a later walk builder).

Pre-push checks: noCompanyNames 11 pass; both agent notebooks identical (cmp); bundle-agent-notebook leaves no diff.
Not run: full CI (coordinator runs it on serverless). Open for the coordinator: live proof of 668, 669, 670, 700-c27 on an installed build.

DONE (SHA filled by the pushed commit, see git ls-remote)
