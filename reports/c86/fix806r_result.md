# fix806r (REQ-806, C94-806-LOAD-SLOW) result

Build: 451147c09 (v1.6.2-rc.1, bundle index-zFUPnX1f.js), installed as App inspire-c96-fix806r on my-aws through the workspace installer, 600 use cases seeded as walk806p did.

R01 FAIL desktop 1440x900, 3 loads to first row: 4178, 2556, 2677 ms (cold first load over the 3000 ms bar). Build 451147c09, walk review3 on serverless, 20 rows visible, "Show all 600" present.
R02 FAIL laptop 1280x800, 3 loads to first row: 3200, 2612, 2590 ms (cold first load over the bar). Same build and walk.
R03 PASS fail-first test (c806ReviewLoadTime.test.js): results and usecases answer gzip (wire bytes < 2 MB, server time < 3000 ms, body equals the plain body); fails without the gzip middleware, passes with it. Commit 451147c09.
R04 PASS parallel fetch: ResultsPage.loadResults starts the use cases read with the results read (one fetch path, Show all 600 unchanged).
R05 BLOCKED w63Scale600.ui.test.mjs: Playwright Chromium is not installed on this Arclet; left to the coordinator's serverless CI. The fix806q test and noCompanyNames were run locally.
R06 BLOCKED summary projection (heavy per-row fields lazy): not built; it touches SQL, Technical Design and genie_instruction in the detail and list views, and an install plus walk cycle (~9 min plus walk) did not fit the budget.

TIMING SPLIT (in-page, installed build): /results 3470 ms cold (1559 ms repeat), /usecases 2755 ms; the payloads are ~11 MB and ~14 MB in the warehouse read, so the remaining cost is the warehouse read and transfer on the cold load, not rendering.
Six load times: 4178, 2556, 2677 | 3200, 2612, 2590 ms. 4 of 6 under 3000 ms; the bar is NOT met and was not moved.
Walk caveat: the seeded session tables are minimal, so /sessions, /portfolio, /value/* returned 500 (17 and 18 console errors); this walk does not pass the clean-console check.
Lines: src +53 / -11 (backend/frontend src), tests +26 / -0, plus the rebuilt frontend dist.

ITEM 4: __inspire_value_ledger, __inspire_step_ledger and _ailogs in the shared database: a fresh install into my own scratch schema also created __inspire_value_ledger, so they come from the installer or App, not from fix806q's seeding. Not provably fix806q's own: NOT dropped, reported.

NOT WORKED ON: summary projection, clean-console seeding, other REQs.
D-33 CLEANUP: App inspire-c96-fix806r deleted (DELETING at last check); schemas c96_fix806r_inst (with __inspire_launch, __inspire_session, __inspire_usecases, __inspire_value_ledger) and c96_fix806r_tmp (with the release volume) force-deleted; workspace folders inspire-install-c96-fix806r and walks_c96_fix806r deleted; install, copy and walk job runs ended. No alerts, dashboards or Genie spaces created; grants added: none.
NEXT: build the summary projection (first page without SQL, high_level_design, genie_instruction; lazy detail), seed the full session columns, reinstall and rerun the six loads.
BLOCKED the 3000 ms bar is not met on the installed App (2 of 6 cold loads over); next step is the summary projection.
