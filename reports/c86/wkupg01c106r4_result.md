# wkupg01c106 (REQ-UPG-01 live walk for the DONE flip)

Dev walked: 18c9caed5. Build: v1.6.2-rc.9 dry-run of dev (no publish), built on Arclet inspire-w14.
Profile my-gcp, catalog c98_wk8_inst, scratch schema c98_wkupg01c106_inst, scratch App inspire-c98-wkupg01c106, workspace folder c98wkupg01c106.
Prior walks: qupg01r8 PASS (my-aws, dev 57ab57e3a, session with saved value; needs --session/--uc of a session that has a saved value) and qupg01r9 DONE; no walk yet on my-gcp.
Installer run 553709799646249 (my-gcp) submitted 05:15:45Z.
Local state (Arclet inspire-w14): /home/amr.ali/c98w/wkupg01c106 (it/, out/, repo/), settings ~/rcset_wkupg01c106.json (INSPIRE_RC_SETTINGS), venv it/venv for databricks-sdk, watcher it/watch.sh.
Next: read run 553709799646249 result; `databricks apps get inspire-c98-wkupg01c106 --profile my-gcp` must be RUNNING; prove the setup wizard is skipped (defaults endpoint); pick a session with a saved value answer (existing `__inspire_value_answers` rows readable by the App), grant the App service principal USE CATALOG / USE SCHEMA / SELECT / MODIFY on that session's results schema, then submit_walk.py on my-gcp for walkupg01.mjs at both viewports; D-33 cleanup (App, schema c98_wkupg01c106_inst, workspace folder).


## wkupg01c106r1 (carried into r2)
Installer run 553709799646249 (my-gcp) SUCCEEDED. App inspire-c98-wkupg01c106 RUNNING (1 instance) at https://inspire-c98-wkupg01c106-8259555029405006.gcp.databricksapps.com, v1.6.2-rc.9 dry-run of dev 18c9caed5.
Setup wizard skipped: the deployed app.yaml bakes INSPIRE_DATABASE=c98_wk8_inst._inspire and INSPIRE_WAREHOUSE_ID, which /api/defaults serves (read from the deployed bundle; the endpoint itself is covered by the walk loading /#/build with no wizard).
Saved-value session: 1797644886699985854, use case "Identify Seasonal Activity Trends" (AI018UC007, 3 saved versions in c98_wk8_inst._inspire.__inspire_value_answers). Granted the App SP USE CATALOG on c98_wk8_inst and USE SCHEMA, SELECT, MODIFY, READ METADATA on c98_wk8_inst._inspire.
Walk run 262602911996080 (my-gcp, walkupg01.mjs, both viewports 1440x900 and 1280x800), results folder /Workspace/Users/amr.ali@databricks.com/c98wkupg01c106/walks/wkupg01c106r1_20261219T052942Z.
To delete before DONE (D-33): App inspire-c98-wkupg01c106, schema c98_wkupg01c106_inst, workspace folder c98wkupg01c106; the two grants above are on a shared scratch schema (left in place).

## wkupg01c106r2 (continuation)
Run 262602911996080 (my-gcp) FAILED on the walker's no-4xx gate, not on the feature: the "How the MVP measures it" rows rendered at both viewports (rows shown: Currency, Periods and statuses, Value stops, Target KPI, Hold back a control group; screenshots REQ-UPG-01-settings_1440_rows.png / _1280_rows.png), walker `failures` empty. Root cause: the chosen saved-value session 1797644886699985854 reads source table amrali_wwi.c98_c104w94_src.events, which no longer exists (400/409/403 from grouping/profile, implement/columns, implement/plan, value/scope). Fixture, infrastructure-free, no product change.
Fix of the fixture: new saved-value session 1797628594130846321, use case "Grow Revenue from Repeat Customers" (AI009UC016, 3 saved versions), source c98_wk8_data.fixture.orders (5000 rows) exists; granted App SP USE CATALOG on c98_wk8_data and USE SCHEMA, SELECT on c98_wk8_data.fixture.
Walk run 541776339776314 (my-gcp, walkupg01.mjs, both viewports), results /Workspace/Users/amr.ali@databricks.com/c98wkupg01c106/walks/wkupg01c106r2_20261219T054628Z.
To delete before DONE (D-33): App inspire-c98-wkupg01c106, schema c98_wkupg01c106_inst, workspace folder c98wkupg01c106.

## wkupg01c106r3 (continuation)
Run 541776339776314 (my-gcp) FAILED again in the walker, not the feature: session 1797628594130846321 also holds a built MVP, so /#/build read its results schema (403 SELECT on c98_wk8_inst._inspire_live_walk_ai009uc019, 404 on the deleted App inspire-live-walk-order-2) and a Permission Required dialog covered the page; Edit on the Value dialog was never reached (screenshot shows the dialog). Fixture, no product change.
Fix of the fixture: new saved-value session 1797552005235955896 (0 built MVPs in c98_wk8_inst._inspire.__inspire_implement; sources c98_wk8_data.fixture.orders and order_items, App SP already granted), use case "Predict Repeat Customer Orders" (AI001UC004, saved version 1).
Walk run 290435765105534 (my-gcp, walkupg01.mjs, both viewports).
To delete before DONE (D-33): App inspire-c98-wkupg01c106, schema c98_wkupg01c106_inst, workspace folder c98wkupg01c106.

## wkupg01c106r4 (continuation)
Run 290435765105534 (my-gcp, walkupg01.mjs) SUCCEEDED; results folder walks/wkupg01c106r3_20261219T055924Z (the r3 line named ...T060054Z, which holds only _scripts). Walk log: both viewports `failures=` empty, console=0, page=0, bad=none. App inspire-c98-wkupg01c106 RUNNING (databricks apps get), v1.6.2-rc.9 dry-run of dev 18c9caed5. Saved-value session 1797552005235955896 (Predict Repeat Customer Orders), Build step, Value dialog data page.
Clicked/seen: /#/build, opened the Value dialog; "How the MVP measures it" lists Currency USD each currency on its own, Periods and statuses every closed period every status, Value stops when use case is off Yes, Target KPI go/inspire picks, Hold back a control group Yes 10% kept aside; Keep and Edit controls present.
Not proven by this walk: served-asset-hash comparison is not in the walker output (not checked); no page number to compare with SQL (rows are saved settings, not counts); Edit/Keep click-through not asserted beyond presence.
REQ-UPG-01 PASS 1440x900 shot reports/c86/shots/REQ-UPG-01_1440x900.png (run 290435765105534, App https://inspire-c98-wkupg01c106-8259555029405006.gcp.databricksapps.com, dev 18c9caed5)
REQ-UPG-01 PASS 1280x800 shot reports/c86/shots/REQ-UPG-01_1280x800.png (same run and App)
D-33 cleanup: App inspire-c98-wkupg01c106 deleted (state DELETING), schema c98_wkupg01c106_inst deleted (get returns does not exist), workspace folder c98wkupg01c106 deleted (does not exist). Grants on shared scratch catalogs c98_wk8_inst and c98_wk8_data left in place. No jobs, alerts, dashboards or Genie spaces created.
DONE 042698816
