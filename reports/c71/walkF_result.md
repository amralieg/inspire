REQ-627 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-812 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-634 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-585 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-530 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-515 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-508 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-506 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-501 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-431 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-189 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-102 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
REQ-017 BLOCKED not walked: no install of dev fa9b795b8 on inspire-fw3-gcp, because the release assets could not be built (see below)
INSTALL BLOCKED app/agent/release/build_assets.py via the internal PyPI proxy (https://pypi-proxy.cloud.databricks.com) gets file links on files.pythonhosted.org; the Arca egress firewall resets them (psycopg-3.3.6 wheel, 8 attempts, Connection reset by peer). No App created, no job started, nothing on my-gcp changed. Not routed around.
NEEDS human: allow files.pythonhosted.org: https://devportal.cloud.databricks.com/tools/arca-egress-allowlist?domain=files.pythonhosted.org (task: build inspire-assets.tar for walkF). Or hand over a prebuilt inspire-assets.tar plus manifest from dev fa9b795b8 (CI rc/build-* branch), then walkF can install through inspire_installer.py.
Setup done: clone on scratch/c71_walkF from origin/dev fa9b795b8; my-gcp, my-aws, my-adp auth OK. Skipped: no destructive step. Note: 10 of 13 rows (627, 812, 634, 585, 530, 515, 508, 506, 501, 431) have a ledger row but no live acceptance check I can run as written: 812, 634, 530, 515 are OPEN umbrella or wireframe rows, 508, 506 are design approvals, 501 is DONE (v1.6.0 install).
BLOCKED asset build firewalled (files.pythonhosted.org), install and all 13 rows not walked
