# wkmvp2s result (REQ-214, REQ-269, REQ-330, REQ-331 live walks on my-gcp)
Build: dry-run release v1.6.2-rc.9 from origin/dev c433ec946 (dry-run only, not published). Fixtures: c98_wkmvp2_data.sales.orders and visits (left by the previous session). Install target: scratch App inspire-c98-wkmvp2 on my-gcp, catalog c98_wkmvp2_inst.
Install in progress (drive_install.py, log ~/c98w/wkmvp2s/it/install.log). Not yet worked: discovery, MVP build, the four row walks.
Continuation wkmvp2sr1 (13:3xZ): previous last line "Run states now: my-gcp=UNKNOWN" was only a state probe; installer run 900675498340553 (my-gcp, v1.6.2-rc.9) is still RUNNING (not a failure), driven by the live drive_install.py process on inspire-w12. Not yet worked: discovery, MVP build, the four row walks.
WAITING 900675498340553 my-gcp when SUCCESS probe /api/defaults and served asset hash on inspire-c98-wkmvp2, then submit discovery on c98_wkmvp2_data
