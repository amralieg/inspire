REQ-657 ON-DEV: dev 4490d0130 already fixes it. Commits 6393e0d0b (app: Overview summary first, no use-case tables, no build order), 158163a35 (fail-first test), 12c12d048 and b477d4c4d (order summary, tiles, value map); Download Excel is on the Use cases tab (REQ-658, ResultsPage.jsx).
Tests (local, app/frontend, one file per run): resultsNav.ui 9/9 pass (summary then figures then graph, no use-case table, no Suggested build order, no Download Excel on Overview); review.ui 11/11 pass (Suggested build order absent); req658Excel.ui 1/1 pass (Download Excel on Use cases tab). A first 3-file run timed out on page.goto in 3 tests (cold start); all pass singly.
No code change, so no APP commit; NOT-WALKED (no live walk needed).
DONE 72b36ede4
