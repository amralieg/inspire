# walk593c result (REQ-593, REQ-1258)

Build: origin/dev a35464e58 as release v1.6.2-rc.1, installed through the workspace installer (local_files=1) on a scratch App on my-gcp. Served asset index-B89Kfxt_.js matched the built frontend; wizard reachable (J01/J02/W01/W02 PASS in run 861821381382534).
App URL (deleted): https://inspire-c84-walk593c-8259555029405006.gcp.databricksapps.com

Fixture: scratch catalog with schema tmp, tables readable_items and revoked_orders. The App SP had SELECT on the whole catalog, so a table named on the bar proves the run read as the person.

R03 BLOCKED Not walked. The walk crashed at wizard step W03 (picker) in 3 attempts, so no table was selected, no revoke after selection, no Inspire run and no Monitor page. Runs 121675834483252, 792830091480805, 861821381382534 (the last INTERNAL_ERROR/FAILED, W03 locator timeout 20 s, W04..W09 BLOCKED, session null). Evidence: reports/c84/walk593c_shots/R03_W03_picker_no_access.png shows revoked_orders as "No access" in the picker for the signed-in person (inspire_test_nonadmin) although the walk SP's effective privileges list SELECT (grants get-effective, checked before run 4). Likely cause: the picker identity is not the grant principal I used, or UC grant propagation lag. Undiagnosed; this is a walk/fixture problem, not a product FAIL. The checkbox for a "No access" row does not exist, so journey.mjs times out. Also ~1300 s of budget remained after the first diagnosis, not enough for a full Inspire run (>5 min) at two viewports.

Not worked: R03 at 1440x900 and 1280x800; revoke-after-select (mechanism fixed in journey.mjs, plain REVOKE with --revoke-principal, never exercised); the RequestAccessBar.
Next: grant SELECT to the principal the picker actually uses (check the App's user identity for inspire_test_nonadmin), then rerun with journey.mjs --revoke-table.

Tooling change: app/scripts/live_walk/journey.mjs --revoke-* flags and walk593c.mjs (R03 rowwalk spec), no product code.

D-33 cleanup: App inspire-c84-walk593c deleted; install folder and walks folder in the workspace deleted; scratch catalog (schema tmp, tables, volume, grants) deleted. Local it/ folder left (own folder, not persisted). No skipped destructive steps.

BLOCKED walk crashed at W03: picker shows the fixture table as No access for the signed-in person
