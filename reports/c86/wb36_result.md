REQ-467 BLOCKED d3e8b1a94 none none no install; walk467.mjs exists (needs a finished discovery session); builder result says superseded by REQ-784
REQ-477 BLOCKED d3e8b1a94 none none process row, no UI behaviour; not walked
REQ-482 BLOCKED d3e8b1a94 none none no install; walk482.mjs exists, needs a use case with no calculated value
REQ-485 BLOCKED d3e8b1a94 none none no install; new walk485.mjs added (syntax-checked only, never run)
REQ-491 BLOCKED d3e8b1a94 none none audit row, no UI behaviour; not walked
REQ-498 BLOCKED d3e8b1a94 none none no install; layout check not done (dry-run release built at it/work/v1.6.2-rc.9-dry)
D-33: nothing created in the workspace (install never ran); local folder ~/c98w/wb36 only.
BLOCKED install not run: drive_install.py failed with ModuleNotFoundError: No module named 'databricks' (rc_install.py line 18); fix is installing databricks-sdk via the pypi-proxy, then re-run it/build.sh; session over its 3600s budget
