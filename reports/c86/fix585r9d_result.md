# fix585r9d (REQ-585 R9)

Root cause (not (a), not (b)): the wizard find path launches with no 04_table_election (LaunchPage.jsx:1025 drops it; runPlans.js bodyOf:168-173 never sets it; the launched run's params hold no 04 key).
labelBeforeLaunch (appTableLabels.js:207) treated a missing election as "skip", so labelProgress.track never reported (labelProgress.js read -> state none) and StartWizard.jsx:396 / BusyNote.jsx:36 polled 0 of 0.
Hops: StartWizard.jsx:396 -> BusyNote.jsx useServerCount:36 -> GET /api/inspire/labels/progress (labelProgress.js:37) -> server.js:3105 labelTablesBeforeLaunch -> appTableLabels.js:207. App log of the old build: 202 after 8 s, one 200 of 70 bytes (none), then 304s.
Fix: absent election = decide (canonicalTableElection, notebook default). Commit 5b40f72607 on fix/c86_fix585r9c (cherry-picked here). Closing grep: one site reads 04_table_election for this gate.
Test: c39LabelsUx "REQ-585 R9" fails on base (progress undefined), passes after; c37+c39 15/15 pass; noCompanyNames 9/9; notebooks cmp equal, bundle no diff. +1 src line changed, +9 test lines.

Live walk: scratch App inspire-c86-fix585r9 reinstalled via installer run 264540390311402 (deployment 2026-12-15T20:56Z); walk run 346196026518200 (my-gcp), results /Workspace/Users/amr.ali@databricks.com/walks/c86r9d_20261215T205859Z (shots/).
R8A_devbadge 1440x900 PASS; 1280x800 PASS (Dev badge on schema row)
R8B_devpick 1440x900 PASS; 1280x800 PASS (ticked the dev schema, warning shown, Next enabled)
R9_progress 1440x900 PASS; 1280x800 PASS (Next through Classify, Include all, Review, Start; "Labelling tables: n of N tables" seen while pending; no console errors, no 4xx/5xx)
Not verified: served asset hash vs build (backend-only change, no frontend rebuild; I did not compare hashes).
Walk-launched Discover runs 1038685808154298 and 273758830709671 cancelled.

Cleanup D-33: deleted schemas c78_walkdev.dev_c86, amrali_cat.c86_fix585r9_tmp (confirmed gone); issued App delete inspire-c86-fix585r9 and workspace folder inspire-install-c86-fix585r9 (App delete state not re-confirmed). Left: walk result folders under walks/c86r9*.

DONE 5b40f72607
