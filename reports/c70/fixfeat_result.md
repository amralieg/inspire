REQ-420 BLOCKED not started: no scratch App installed, no walk, no fix.
REQ-627 BLOCKED not started: same.
REQ-608 BLOCKED not started: same.
REQ-593a BLOCKED not started: same.
REQ-616 BLOCKED not started: same.
Done: assets built (INSPIRE_ASSETS_PYPI=https://pypi-proxy.cloud.databricks.com, cache seeded from rc.6 assets, no firewall workaround); App zip built from origin/dev 8674b5d57 (8865188 bytes). Not done: release.py build, installer run on my-gcp, App inspire-fix-c70 (harness build_release.sh/py were missing; my own wait loop matched the wrong line and stalled ~85 min).
Next: release.py build --assets out/inspire-assets.tar --app-zip out/base/app.zip, import to a workspace folder with inspire_installer + settings (local_files 1), run guard notebook, then walks.
BLOCKED no scratch App installed; no commits on lane/c70_feat beyond origin/dev 8674b5d57
