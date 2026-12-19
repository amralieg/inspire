# q594cr2 result (continues q594c) (REQ-594c)
Step 1: origin/dev f039e503e already satisfies the row. Brand perception and external factor are drivers (valueDrivers.json, commit f65250512); each ticked driver gets its own value-dialog page (driver:<id>) and economic factors get the Market and public data page. Tests T-594-c-01, c-03, c-04 pass on dev (r594_valueKinds.test.js + r594_valueModel.test.mjs: 14 pass, 0 fail). No code change needed.
Note: extraStepsOf in valueModel.js has no UI caller (only its test); the pages come from driversOn(). Not changed.
Step 3 live proof: dry-run release v1.6.2-rc.9 built from branch sha 0568451 (leak scan 0 hits), installer run 188290370234947 on my-gcp (catalog c98_wk8_inst, scratch App inspire-c98-q594c, workspace folder c98q594c, work folder ~/c98w/q594c/it).
Created, to delete before DONE (D-33): App inspire-c98-q594c, its schema in c98_wk8_inst, workspace folder /Users/<me>/c98q594c.
REQ-594c FIXED-ALREADY-ON-DEV 0568451 unit proof c-01/c-03/c-04 PASS; live walk pending
q594cr2: installer run 188290370234947 TERMINATED SUCCESS on my-gcp. Walk script app/scripts/live_walk/walk594c.mjs (read-only demo run kinds-retail, 1440x900 and 1280x800) submitted as serverless job run 972957181360076 on my-gcp, results folder /Workspace/Users/<me>/walks/q594cr1_20261219T054334Z. Not yet judged; no PASS claimed.
To delete before DONE (D-33): App inspire-c98-q594c, its schema in c98_wk8_inst, workspace folder c98q594c, walk results folder above.
q594cr2: run 972957181360076 (my-gcp) INTERNAL_ERROR/FAILED. Root cause (read from walk.log and the row screenshot): walker defect, not a product failure. walk594c.mjs opened the read-only demo run (/#/demo/kinds-retail/review); the demo Review list has no use case selection checkbox and no "Calculate value"/"Edit value" button, so the first locator.waitFor timed out (60 s) at both viewports; console=0 page=0 bad=0. Infrastructure was fine, so no resubmit.
Fix: app/scripts/live_walk/walk594c.mjs now needs --session <finished run id> and opens /#/review/<session> (first file to look at for any rerun). A live PASS needs a finished Discover run on an installed build; none exists on my-gcp for the scratch App.
REQ-594c_desktop FAIL walker opened the read-only demo (no value dialog): waitFor timeout at 1440x900, 0 console errors, 0 4xx/5xx; run 972957181360076 my-gcp; screenshot REQ-594c_desktop.png (demo Review page)
REQ-594c_laptop FAIL same cause at 1280x800; run 972957181360076 my-gcp
REQ-594c UNIT PASS origin/dev f039e503e already satisfies the row (tests T-594-c-01/c-03/c-04, 14 pass, 0 fail); live walk NOT proven
Cleanup (D-33): deleted App inspire-c98-q594c, workspace folder c98q594c, walk folder q594cr1_20261219T054334Z. No schema was created for this App (none exists in the installer catalog), so none deleted.
DONE 6a31ff413
