# v071 result (REQ-071)

Finding 1: the ledger row REQ-071 on origin/dev is the CI leak step (already FIXED in q071). The gap the brief names (Copy button clipboard text, scrollable statement box in the permission dialog) is the row REQ-300. The walk was prepared for REQ-300's dialog.
Progress: branch scratch/c98_v071 from origin/dev 56d14ea0e; wheels built through the proxy (out/inspire-assets.tar, 209 files, sha256 1165374c...). rc_release.py dry-run then failed: tag v1.6.2-rc.71 is not single-digit semver. Re-run with tag v1.6.2-rc.7 (settings ~/rcset_v071.json, script ~/c98w/v071/it/build.sh, wheel step is cached).
Not done: no install, no walk, no screenshots, no code change, no App or job created (nothing to delete, D-33).

REQ-071 BLOCKED no install or walk: 3600s budget spent waiting on the wheel build, then tag format error
BLOCKED time budget exhausted before install; next builder: fix tag to v1.6.2-rc.7 in it/build.sh, build, drive_install.py on my-gcp, walk REQ-300 dialog at 1440x900 and 1280x800
