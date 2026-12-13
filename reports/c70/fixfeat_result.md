REQ-420 BLOCKED not started: code is already on dev (ab8a514e7, 5afd965f1, 48956b49d); ledger says live walk pending; failure cannot be named without a live walk, and no scratch App could be installed.
REQ-627 BLOCKED not started: ledger row is OPEN with no concrete live check; needs the scratch App walk first.
REQ-608 BLOCKED not started: same; 150-finding UI audit, needs the scratch App walk first.
REQ-593a BLOCKED not started: same; needs the scratch App walk first.
REQ-616 BLOCKED not started: same; full-catalog walk needs the scratch App.
Cause: building the install assets (app/agent/release/build_assets.py, internal PyPI proxy) was refused by the egress firewall. The proxy index points wheel downloads at files.pythonhosted.org, which reset the connection (psycopg-3.3.6 wheel, retried). Not routed around. Without inspire-assets.tar no release can be built, so inspire-fix-c70 was not created on my-gcp. No code changed; lane/c70_feat has no commits beyond origin/dev 8674b5d57.
Needs from a human: allow files.pythonhosted.org for Arca (https://devportal.cloud.databricks.com/tools/arca-egress-allowlist?domain=files.pythonhosted.org), or supply a prebuilt assets folder for version v1.6.2.
BLOCKED asset build refused by egress firewall (files.pythonhosted.org); no scratch App, no walks, no fixes
