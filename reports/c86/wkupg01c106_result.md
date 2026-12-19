# wkupg01c106 (REQ-UPG-01 live walk for the DONE flip)

Dev walked: 18c9caed5. Build: v1.6.2-rc.9 dry-run of dev (no publish), built on Arclet inspire-w14.
Profile my-gcp, catalog c98_wk8_inst, scratch schema c98_wkupg01c106_inst, scratch App inspire-c98-wkupg01c106, workspace folder c98wkupg01c106.
Prior walks: qupg01r8 PASS (my-aws, dev 57ab57e3a, session with saved value; needs --session/--uc of a session that has a saved value) and qupg01r9 DONE; no walk yet on my-gcp.
Installer run 553709799646249 (my-gcp) submitted 05:15:45Z.
Local state (Arclet inspire-w14): /home/amr.ali/c98w/wkupg01c106 (it/, out/, repo/), settings ~/rcset_wkupg01c106.json (INSPIRE_RC_SETTINGS), venv it/venv for databricks-sdk, watcher it/watch.sh.
Next: read run 553709799646249 result; `databricks apps get inspire-c98-wkupg01c106 --profile my-gcp` must be RUNNING; prove the setup wizard is skipped (defaults endpoint); pick a session with a saved value answer (existing `__inspire_value_answers` rows readable by the App), grant the App service principal USE CATALOG / USE SCHEMA / SELECT / MODIFY on that session's results schema, then submit_walk.py on my-gcp for walkupg01.mjs at both viewports; D-33 cleanup (App, schema c98_wkupg01c106_inst, workspace folder).

WAITING 553709799646249 my-gcp read the installer result, confirm App RUNNING and defaults endpoint, then submit walkupg01.mjs via submit_walk.py (base /Workspace/Users/amr.ali@databricks.com/c98wkupg01c106/walks) with a saved-value --session/--uc
