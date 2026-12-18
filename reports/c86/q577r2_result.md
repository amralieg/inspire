REQ-577 STEP1 origin/dev 4b8715de2 already carries the feature (Start New Discovery button, 2-choice wizard step 1, Find suitable data for me / I'll choose it myself, production-catalog advice; 21 commits grep REQ-577, e.g. 8a08742d0). Ledger row text is stale (still says "not on dev"). No code fix needed.
Live proof: installer run 696146228183972 on my-aws, scratch App inspire-c98-q577, schema amr_ali_cat._inspire, build = dev 4b8715de2 (dry-run v1.6.2-rc.9). Walk script app/scripts/live_walk/walk577.mjs.
INSTALL CONFIRMED installer run 696146228183972 my-aws TERMINATED SUCCESS; App inspire-c98-q577 RUNNING at https://inspire-c98-q577-7474654331476930.aws.databricksapps.com (build dev 4b8715de2, dry-run v1.6.2-rc.9); served hash is checked inside the walk job.
Walks submitted via submit_walk.py: desktop 1440x900 run 859609599877765 (results /Workspace/Users/amr.ali@databricks.com/walks/q577_20261218T165426Z), laptop 1280x800 run 266300091135896 (results /Workspace/Users/amr.ali@databricks.com/walks/q577_20261218T165445Z).
PASS1 walks (build dev 4b8715de2, App https://inspire-c98-q577-7474654331476930.aws.databricksapps.com, my-aws, 0 console errors, no 4xx/5xx; screenshots in reports/c86/q577r2_shots for desktop 1440x900):
desktop_S01_start_button PASS run 859609599877765 one coloured Start New Discovery button (rgb 212,42,21), old I have data/No data cards gone
desktop_S02_runs_list PASS run 859609599877765 Previous runs heading and demo run row present
desktop_S03_wizard_opens PASS run 859609599877765 clicked Start New Discovery, wizard step Start
desktop_S04_path_choices PASS run 859609599877765 Path step offers Discover use cases from data and Match use cases to existing data
desktop_S05_data_step FAIL run 859609599877765 find false; choose false; advice true. Cause: walk577.mjs matched the pre-REQ-587 labels; screenshot shows the Data step with "Let go/inspire find suitable data" and "Let me choose" plus the production-catalog advice. Script fixed, re-walked below.
laptop_S01..S04 PASS, laptop_S05 FAIL (same cause) run 266300091135896, 1280x800.
RE-WALK with fixed walk577.mjs: desktop run 1087278510742595 (results /Workspace/Users/amr.ali@databricks.com/walks/q577_20261218T170521Z), laptop 1280x800 run 777532263655286 (results .../q577_20261218T170538Z).
WAITING 1087278510742595+777532263655286 my-aws when both end: read walk.log/results.json from the two result folders, record S05 (and S01-S04) per viewport, commit and push, delete App inspire-c98-q577 (D-33), then DONE
