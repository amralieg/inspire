# fixmerge8 result (branch scratch/c86_fixmerge8, from merge8)
- python_6of16 (merge8+merge9) app/agent/tests/unit/v145_lakebase_test.py: shell_sql.py reads_table_fit docstring held "IDENTIFIER('...')", which the Spark-function scan reads as a call. FIXED (docstring reworded). Local scan matches dev.
- frontend_40of64 / 64of64 / 41of64 (REQ-806 600-use-case timing, c25/w63Scale600): valueMapTags.js:placeTags from fix812d scanned every box per spot (561-1242 ms for 600 bubbles vs 31-96 ms on dev). FIXED d72844838 (box grid; unit test 600 tags <450 ms fails before). UI w63/c25 pass after.
- frontend_61of64 (merge8+merge9) c84Fix812dValueMapCrowd: UC19/UC21 tag boxes overlap in CI only; passes locally even under load. HYPOTHESIS (not proven): wider CI bold font. FIXED d72844838 as 1.5 px clearance (unit test fails before). Needs CI proof.
- frontend_47of64 implementTables (merge8 only; not red on merge9): passes locally 1 of 1. UNPROVEN, not rerun 3x.
- frontend_50of64 (merge8) / 51of64 (merge9) wheelRegions trackpad slides, 120 s timeout: passes locally (27 s) 1 of 1. UNPROVEN.
- merge9 frontend_38of64 req825RunCheck403 "dialog lists the grant the payload names": RED locally on merge9, NOT FIXED (out of time). merge9 added a test line + HarnessApp change.
- merge9 frontend_41of64 Monitor body words 81>80 (req510L4MonitorRunBuild): passed locally on merge9 (in the 43 passes); other 41 red was REQ-806 timing (fixed above).
- merge9 frontend_50of64 PDF of 600 use cases 32-43 s: not run. merge9 frontslow_1of1 (showcaseBundles): file timed out at 597 s locally on merge9, not diagnosed.
Lines: src +22/-4 (valueMapTags.js), +1/-1 (shell_sql.py); tests +17/-0 (c66Wave812Labels.test.mjs); dist regenerated.
BLOCKED time budget: 403 dialog (merge9), PDF timing, showcaseBundles, implementTables, wheelRegions undiagnosed
