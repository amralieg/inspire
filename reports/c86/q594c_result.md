# q594c result (REQ-594c)
Step 1: origin/dev f039e503e already satisfies the row. Brand perception and external factor are drivers (valueDrivers.json, commit f65250512); each ticked driver gets its own value-dialog page (driver:<id>) and economic factors get the Market and public data page. Tests T-594-c-01, c-03, c-04 pass on dev (r594_valueKinds.test.js + r594_valueModel.test.mjs: 14 pass, 0 fail). No code change needed.
Note: extraStepsOf in valueModel.js has no UI caller (only its test); the pages come from driversOn(). Not changed.
Step 3 live proof: dry-run release v1.6.2-rc.9 built from branch sha 0568451 (leak scan 0 hits), installer run 188290370234947 on my-gcp (catalog c98_wk8_inst, scratch App inspire-c98-q594c, workspace folder c98q594c, work folder ~/c98w/q594c/it).
Created, to delete before DONE (D-33): App inspire-c98-q594c, its schema in c98_wk8_inst, workspace folder /Users/<me>/c98q594c.
REQ-594c FIXED-ALREADY-ON-DEV 0568451 unit proof c-01/c-03/c-04 PASS; live walk pending
WAITING 188290370234947 my-gcp when SUCCESS: open App inspire-c98-q594c, open a use case value dialog, tick Brand perception and External factor kinds, check their driver pages and the Market page at 1440x900 and 1280x800 (0 console errors, no 4xx/5xx, one screenshot per viewport), record PASS/FAIL, then delete the App, schema and folder and write DONE
