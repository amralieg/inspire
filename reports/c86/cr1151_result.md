REQ-1151 ALREADY-ON-DEV 6dbc404f1 (fix: shell uses the standard library HTTP client, no requests/SDK) and 78a717e21 (guard test) in app/agent/tests/unit/v141_app_shell_test.py: 4 passed (every_module_..._imports_only_what_the_app_runtime_provides, planted_requests_import_fails_the_gate, embedded_shell_imports_only..., shell_reaches_workspace_without_requests_or_the_sdk), origin/dev 6e18ce464
REQ-1151 live proof NOT-WALKED: needs an install of current dev plus a walk (REQ-634); no App created, nothing to clean up (D-33)
DONE 4d47ab588
