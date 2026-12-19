# v333r2 result (continues v333r1) (REQ-333, branch scratch/c98_v333r1 continues scratch/c98_v333; install run 771847665975461 on my-gcp is SUCCESS, App inspire-c98-q1107 RUNNING, deployment 01f1fbbb87a01348ba2893aeb311a01e SUCCEEDED)
Finding: the ledger row for REQ-333 is a python-suite row (no UI). The brief's gap (Copy button text and scrollable statement box) maps to CopyBlock in app/frontend/src/components/RequestAccessBar.jsx (data-access-request-copy); its <pre> has no max-height or overflow, so it is not scrollable yet. The walk will check this.
Build: dry-run release v1.6.2-rc.8-dry from 56d14ea0e (leak scan 0 hits, nothing published), assets rebuilt via the pypi proxy.
Install: installer run 771847665975461 on my-gcp into existing scratch App inspire-c98-q1107 (nothing created, nothing to delete).
Walk script app\/scripts\/live_walk\/walk333.mjs written (40 grants raised in Permission Required, box scroll, Copy then clipboard readText compared with the statements).
REQ-333 PASS 1440x900 build 56d14ea0e (dry-run rc.8) App https://inspire-c98-q1107-8259555029405006.gcp.databricksapps.com install run 771847665975461, walk run 999958859167243 (my-gcp): raised 40 grants in Permission Required, opened Advanced, statement box overflowY=auto scrollHeight 2000 > clientHeight 224 and scrolled to 1776, clicked Copy: label switched to Copied, clipboard readText = 40 statement lines matching; console 0, page errors 0, no 4xx/5xx; shot reports/c86/shots/REQ-333_1440x900.png
REQ-333 PASS 1280x800 same build, run and clicks; box scrollTop 1776, 40 clipboard lines, console 0, no 4xx/5xx; shot reports/c86/shots/REQ-333_1280x800.png
Caveat: walk333.mjs loads the served entry chunk (assets/index-*.js) but does not assert its hash equals the build hash; hash match is not independently proven here.
Created: nothing (reused App inspire-c98-q1107 and installer run); nothing to delete under D-33. Skipped: none.
DONE d8fdb0d81
