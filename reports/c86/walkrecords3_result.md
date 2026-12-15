# walkrecords3 result
Root cause of walkrecords2 run 325245082467337 FAIL (both viewports, Edit click timeout): the walk's checkbox list began with the header "Select all" checkbox, which matches /^Select /, so no row matched and the click timed out. Fixed with rowLabels() in app/scripts/live_walk/walkrecords0.mjs; fail-first test in test/walkrecords0.test.mjs (import error before, 3/3 after). Same /^Select / pattern remains in journey.mjs, matrix.mjs, walk_o.mjs (title lists would include "all"): noted, not touched. walkc65006.mjs '/#/choose' wrong route: noted only.
C86-VALUE-RECORDS0_desktop PASS walk run 951700067404801 (1440x900, session 1797370463314915692, build = App inspire-c87-walkrec1 installed from scratch/c86_walkrecords1, walk script commit aa93bc1f5): clicked Edit value then Recalculate on 3 rows; Records counted read "counting…" then 230 then 420 (never 0); console/page/4xx-5xx errors 0.
C86-VALUE-RECORDS0_laptop PASS same run (1280x800), same SEEN values, 0 errors.
Not verified: served asset hash vs build (not checked); per-row screenshots were left in the deleted results folder.
Cleanup (D-33): deleted App inspire-c87-walkrec1 (my-gcp), workspace folders inspire_install_c87walkrec1 and walks_c87walkrec1. Not deleted: grants on the walk scope catalog/schema (not mine to drop) and the "Live walk" jobs (not in predecessor lists).
DONE aa93bc1f5
