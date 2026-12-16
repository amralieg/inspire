# walk800v (REQ-800 lifecycle walk, L03 and L04), my-adp
Build v1.6.2 from dev a996f3f15, App inspire-c93-walk800u (https://inspire-c93-walk800u-7405617889454112.12.azure.databricksapps.com). Branch fix/c93_walk800s.
Pre-check: the only job of the App service principal is the Discover job 1036650279180783 (not running); no run of it active before the build start.
L03 step 1 (Implement build start) first try: Build it Now blocked in the UI ("go/inspire cannot manage Serverless Starter Warehouse"); fixed by granting the App SP CAN_MANAGE on warehouse 2ad1b26db73a7c6f (own grant, to be revoked in cleanup). Walk run 850661172483856 FAIL B03 (before grant).
L03 step 1 second try: walk run 695772849441023 (mvp.mjs, desktop): B01 list, B02 wizard, B03 start PASS (clicked Build MVP, stepped the wizard, "All Good, Build it Now"). Build run 936117883189434 (job 923223370125391, "go/inspire - MVP - AI001UC005 Plan Weekly Product Demand - v1") RUNNING at 06:23Z after 3 min.
L03 vibe (walk800 --phase vibe, both viewports) WAITING for the build to end.
L04 WAITING for L03. D-33 cleanup pending (also revoke the CAN_MANAGE grant on warehouse 2ad1b26db73a7c6f for the App SP).
WAITING 936117883189434 my-adp: when the build run ends, run walk800.mjs --phase vibe (desktop, laptop; --session 1797399878418408576 --uc AI001UC005 --db amrali_semunity.c93_walk800u --warehouse 2ad1b26db73a7c6f --state /Workspace/Users/amr.ali@databricks.com/walks/w800u_state), then --phase uninstall, then cleanup
