# q787 result (REQ-787)

REQ-787 already on origin/dev (base 9510676c2): Discover time budget removed by 1508b05d1 (app/agent/agent/inspire_lib.py, discover_time_budget_minutes and its skip logic gone; test app/agent/tests/unit/w35_no_discover_budget_test.py), no node labelled "time budget" by c35 (c35Classify tests). No src change needed. Earlier live PASS on a prior base: c104w44 (run 1040924476016257). Remaining wizard-route "time budget" partial notes (scopeCounts, scopeDomains, server picker) are separate 60 s proxy guards (RC7W-W1b-02), not the Discover budget; left as is.

Live proof on current origin/dev 9510676c2: dry-run v1.6.2-rc.9 built on my-aws, installer run 307741891530947 submitted for scratch App inspire-c98-q787 (settings ~/rcset_q787.json, catalog amr_ali_cat, schema c98_q787_inst, workspace folder c98q787). Walk (1440x900 and 1280x800, no "time budget" text in wizard steps 1-2, 0 console errors, no 4xx/5xx) is the next step. D-33: delete App inspire-c98-q787 and schema c98_q787_inst after the walk.

WAITING 307741891530947 my-aws when run is SUCCESS: confirm App inspire-c98-q787 serves the build, submit_walk.py (--base /Workspace/...) with walkreq787.mjs at both viewports, record PASS/FAIL row, delete App and schema, then DONE

Walk submitted (run 316213556306267 on my-aws, App https://inspire-c98-q787-7474654331476930.aws.databricksapps.com, results /Workspace/Users/amr.ali@databricks.com/c98q787r1/q787r1_20261219T055325Z). App confirmed RUNNING on build 9510676c2 (install run 307741891530947 SUCCESS). Created, still to delete (D-33): App inspire-c98-q787, schema amr_ali_cat.c98_q787_inst, workspace folder c98q787.
WAITING 316213556306267 my-aws when run is SUCCESS: read walk results from the results folder (both viewports, screenshots, console/4xx/5xx), record REQ-787 PASS/FAIL row, delete App inspire-c98-q787 and schema c98_q787_inst, then DONE

q787r2 walk read (run 316213556306267 my-aws SUCCESS, results /Workspace/Users/amr.ali@databricks.com/c98q787r1/q787r1_20261219T055325Z, walk.log rc=0):
REQ-787_desktop PASS 1440x900 on build 9510676c2, App https://inspire-c98-q787-7474654331476930.aws.databricksapps.com, wizard steps 1-2 show no Discover time budget, console=0 page=0 bad responses none, shot shots/REQ-787_desktop.png, runs 307741891530947 (install) 316213556306267 (walk), branch scratch/c98_q787r2
REQ-787_laptop PASS 1280x800 on build 9510676c2, same App and checks, console=0 page=0 bad responses none, shot shots/REQ-787_laptop.png
REQ-787 PASS no source change (fix already on origin/dev 1508b05d1, base 9510676c2)
D-33 cleanup: App inspire-c98-q787 delete issued, state DELETING (compute stopping); schema amr_ali_cat.c98_q787_inst confirmed gone ("does not exist"). Left in place (kept as walk evidence, not deleted): workspace folders /Workspace/Users/amr.ali@databricks.com/c98q787 and .../c98q787r1 (results and screenshots). No jobs, alerts, dashboards or Genie spaces created.
DONE ae67ac108
