# hz16 REQ-125 REQ-141 REQ-171 REQ-175 REQ-302 REQ-611 REQ-614 REQ-615 REQ-620 REQ-621
Base origin/dev 77dfb9587 (has febd13410 REQ-1481..1485 and ab99ebbc1 REQ-1419). Dry-run release v1.6.2-rc.9 built with rc_release.py --dry-run (nothing published), installed onto the existing App inspire-c98-q479f1 on my-aws, installer run 1096267810343650.
REQ-614 NOT-WALKABLE dev 77dfb9587: release-tooling disk use, no product surface. Evidence: pytest app/agent/tests/unit/v210_release_tools_test.py (T-614-01 one cached copy of each asset, T-614-02 dry run drops -dry-b and scratch) with req615_python_walker_test.py: 84 passed, 1 skipped.
REQ-615 NOT-WALKABLE dev 77dfb9587: walks run on Databricks serverless (this session's walks use submit_walk.py on my-aws); no product surface. Evidence: pytest app/agent/tests/unit/req615_python_walker_test.py (same run, 84 passed, 1 skipped).
INSTALL RUNNING installer run 1096267810343650 my-aws, App inspire-c98-q479f1
