# devapp result (C75)
SETUP PASS build=origin/dev 971037cca (release v1.6.2-rc.75, assets hash a4b8daa6a8fe) App=https://inspire-c75-devapp-7474654331476930.aws.databricksapps.com profile=my-aws workspace folder c75_devapp_install; installer run 300223013652617 SUCCESS, Deploy SUCCEEDED, bundle_20261214_202630. Step 1: rc.6 assets tar pins (psycopg 3.3.6, sqlglot 30.11.0, CLIs 1.22.1/0.2.1) equal dev pins, but its notebook assets (app_shell, fx_averages, prompts, result_history) did not match dev; rebuilt assets with build_assets.py using the rc.6 wheels/CLIs as sha256 cache and the internal PyPI proxy for metadata (no files.pythonhosted.org needed).
INSTALL-NOTE Lakebase catalog creation 403 (no CREATE CATALOG on metastore) and system.ai model EXECUTE grants 403 (23 Permission Required lines); not blocking the install.
DEFAULTS-CHECK BLOCKED GET /api/defaults (envSkipsSetupWizard) on the App needs a workspace OAuth/PAT bearer; my rules forbid minting a bare token without Amr's explicit OK. App is RUNNING/ACTIVE at the URL above.
REQ-593a BLOCKED not walked: no authenticated App access (same cause); App ready on build 971037cca for a walker with a signed-in browser
REQ-C47-004 BLOCKED not walked: no authenticated App access (same cause)
REQ-445 BLOCKED not walked: no authenticated App access (same cause)
BLOCKED authenticated access to inspire-c75-devapp (token/browser sign-in); App is installed and shared CAN_USE to all workspace users
