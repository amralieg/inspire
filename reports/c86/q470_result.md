REQ-470 FIXED-ON-DEV 92c9a45ed origin/dev already holds the REQ-470 fixes (3b9344b4e long names wrap in Your filters, blank-role sponsor blocks Get Started; journey tests ab4469991, 375a3e3b7, d972e3f91). No new code change needed.
LOCAL journeyFilters + journeyDataManagement + journeyStrategy ui tests on 92c9a45ed: 30 pass, 0 fail (mocked backend, both viewports).
INSTALL PASS scratch App inspire-c98-q470 on my-uae, dry-run build v1.6.2-rc.7 from 92c9a45ed, installer run 646990091003795 SUCCESS, App RUNNING.
WALK-FILTERS WAITING live wizard walk (journey.mjs start, Data step with 4 tables, Filters step row filter region=West) run 591098965277552 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98q470walks/q470_20261218T142652Z (shots/, results.json).
WALK-DATAMGMT-STRATEGY NOT-RUN no existing live walk script covers Data Management or Strategy; only the mocked journey tests above prove them so far. Not claimed as PASS.
CLEANUP PENDING App inspire-c98-q470, schema wgen2_scratch.c98_q470_fx (4 tables), walk job runs; delete after the walk is read (D-33).
WAITING 591098965277552 my-uae read results.json and shots from the results folder, record per-row PASS/FAIL for W03_data and W06_filters at 1440x900 and 1280x800, then clean up the App and schema
