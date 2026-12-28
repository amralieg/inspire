REQ-619 BLOCKED not walked: release v1.6.2-rc.7 (dry run of dev 56d14ea0e) built with 0 leak hits; install into inspire-c98-wk7 on my-gcp not started: drive_install.py fails "ModuleNotFoundError: No module named 'databricks'" with the system python3 (databricks-sdk missing); time budget ran out before a venv fix.
Note: the ledger row for REQ-619 is the 500+ use case load; the brief's gap (Copy clipboard text, scrollable statement box in the permission dialog) is covered by existing walk300_408.mjs hook mode (needs --tables, --revoke-app-sp, --warehouse); not run.
Nothing created on any workspace (no App, job, alert, dashboard, Genie space); D-33 has nothing to delete.
Next: python venv with databricks-sdk, rerun drive_install.py (settings ~/rcset_v619.json, release in ~/c98w/v619/it/v1.6.2-rc.7-dry/release), then walk.
BLOCKED databricks-sdk missing for rc_install.py under system python3
