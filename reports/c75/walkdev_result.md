R01 BLOCKED REQ-070: dev head 983264abd, GitHub Actions run 49346694005 (ci, push) status in_progress at last check, no conclusion; prior dev run 49346568052 (head 6f5923feb) concluded failure.
INSTALL OK built from origin/dev 983264abd (tag v1.6.2): offline installer imported into a workspace folder on my-adp with a split-and-join assets upload (sha256 checked), installer job run 152626375549010 SUCCESS, App inspire-wdev-c75 RUNNING, deployment SUCCEEDED, URL https://inspire-wdev-c75-7405617889454112.12.azure.databricksapps.com, schema in an existing scratch catalog. rc_install.py not used.
DEFAULTS BLOCKED GET /api/defaults without a sign-in returns HTTP 401. Reaching it needs a workspace OAuth bearer token or a signed-in browser session; I did not mint or read a token (not allowed without explicit approval) and no signed-in browser exists on this Arclet.
R02 C70-CASEPLAN-400 BLOCKED not walked: no authenticated access to the App (see DEFAULTS)
R03 C70-DOCS-WSLIST-404 BLOCKED not walked: no authenticated access to the App (see DEFAULTS)
R04 C66-DOCS-EXPORT404 BLOCKED not walked: no authenticated access to the App (see DEFAULTS)
R05 C67-START-SYNC-ROUTES BLOCKED not walked: no authenticated access to the App (see DEFAULTS)
BLOCKED App installed but 401 without a workspace token or signed-in browser; need approval to use a my-adp OAuth token for the walk
