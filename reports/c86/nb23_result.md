REQ-271 ON-DEV 6e18ce464 test app/agent/tests/unit/v163_no_legacy_tracking_test.py PASS (also v190_progress_and_recovery_test.py, v195_live_round2_test.py: 36 passed; v163_hold_gate_test.py, v163_app_settings_test.py, v163_admin_link_test.py: 68 passed; local pytest on dev head 4ca26f988, two runs of 3 files)
Covers the 8 named failures: replace_session x5, v163 App re-point + title, v190 progress, v195 step rows. No code change, no new test. Not proven here: "full Python suite 0 failures on the final head" needs the coordinator's serverless Python CI (local runs capped at 3 files).
Created: no Apps, jobs, alerts, dashboards or Genie spaces; nothing to delete. Local only: a venv in the work folder.
DONE 4ca26f988
