# q1197r2 (continues q1197r1) REQ-1197 (walk004b: REQ-004 Measure editor, REQ-022 MVP scope)
Carried from q1197r1: origin/dev 5a64e1fb6 already carries the product fixes for both rows (REQ-004: 1e417f4e5 and req004MoneyFieldsVisible.ui.test.mjs; REQ-022: 2b91683c7, 2279474fc, 6288b868d, bdb28e583). REQ-1197 is walk-only; no product code change.
Build v1.6.2-rc.9 dry-run of 5a64e1fb6, install run 236579035168117 SUCCESS on my-aws, scratch App inspire-c98-q1197 (https://inspire-c98-q1197-7474654331476930.aws.databricksapps.com).
Launch walk run 493629075685635 SUCCESS on my-aws (walks/q1197r1_20261218T130735Z): J01, J02, W01-W09, M01 all PASS at desktop, 0 console errors, 0 page errors, 0 4xx/5xx; one aborted POST /api/run/check on W04 (ERR_ABORTED, navigation, not a 4xx/5xx). Discover job run 402034356872453 launched 13:10Z.
At 13:16Z Discover run 402034356872453 is RUNNING (1% in the monitor), so the Build MVP walk for REQ-004 and REQ-022 cannot start yet.
REQ-004 BLOCKED Measure editor needs a finished Discover run; run 402034356872453 still RUNNING at 13:16Z
REQ-022 BLOCKED MVP scope needs a finished Discover run; run 402034356872453 still RUNNING at 13:16Z
D-33 pending: App inspire-c98-q1197 stays until the Build MVP walk is done, then delete it.
WAITING 402034356872453 my-aws when Discover run 402034356872453 is TERMINATED:SUCCESS, submit the Build MVP walk for REQ-004 and REQ-022 against App inspire-c98-q1197 (viewports 1440x900 and 1280x800), then D-33 delete the App
