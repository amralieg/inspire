# walk004b live walks (REQ-004, REQ-022), my-adp
Build: dev c7841cd1b built as v1.6.2 (release.py build, offline installer run 1035228381965745 SUCCESS). App inspire-c81-walk004b https://inspire-c81-walk004b-7405617889454112.12.azure.databricksapps.com ACTIVE/RUNNING. Neutral source vibe_dryrun_smoke_v2.c79_src (sales_customers, sales_franchises, sales_transactions); App SP granted USE CATALOG/BROWSE, USE SCHEMA/SELECT/READ METADATA and CAN_MANAGE on the starter warehouse (needed for Build MVP). No job of the App SP was running before install (new App).
Finding: the Measure editor is not in the Start New Discovery wizard. It is the "How the MVP measures it" section of the value dialog (Review > Edit value / Calculate value > Recalculate > Next to "Your data" > Edit card > money decisions, Periods and statuses boxes). It needs a finished Discover session. The fresh App has none (home shows "Open a run or start a new one"), so walk run 300037669022224 FAILED both rows with "no session found" (not a product result).
Scripts: reports/c75/walk004b_scripts/walk004b.mjs (REQ-004, args --session ID; copy it into app/scripts/live_walk before submit_walk.py) and buildmvp_c80.mjs (REQ-022 Build MVP). The 8 wizard steps are driven by journey.mjs --phase start (W01-W08).
Discover launch walk: journey.mjs --phase start --plan merge, run 428278262024139 (results /Workspace/Users/amr.ali@databricks.com/walks/w004b_start_20261215T105724Z), 1440x900.
REQ-004_1440x900 BLOCKED no finished Discover session yet; walk004b.mjs ready; run 300037669022224 FAILED for that reason only
REQ-004_1280x800 BLOCKED same
REQ-022_1440x900 BLOCKED needs MVP build after Discover finishes; buildmvp_c80.mjs ready
REQ-022_1280x800 BLOCKED same
Cleanup (D-33): kept App inspire-c81-walk004b, volume vibe_dryrun_smoke_v2.c81_rel.rel and install folder inspire_install/c81_walk004b (the next steps need them; delete the App, volume and schema c81_rel at the end). No jobs, alerts, dashboards or Genie spaces created.
Lines changed: 0 src, 0 tests.
WAITING 428278262024139 when TERMINATED export the folder, read results.json for session id and Discover job run; when that job ends, run walk004b.mjs --session ID at both viewports, then buildmvp_c80.mjs --session ID and record the MVP job run id (REQ-022).
