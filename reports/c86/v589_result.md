# v589 REQ-589 live walk (gap: permission dialog Copy clipboard text, scrollable statement box)
Build: dry-run v1.6.2-rc.5 of origin/dev 56d14ea0e (leak scan 0 hits, nothing published). Target: existing scratch App inspire-c98-wdreq214 on my-gcp (reused).
Install: installer run 711630646241419 submitted 14:47Z; workspace folder c98v589/v1.6.2-rc.5. Local work: ~/c98w/v589 (settings ~/rcset_v589.json).
Next: when the run is TERMINATED SUCCESS, confirm App RUNNING and no walk-SP job running, then submit walk300_408.mjs (Copy text = only GRANT lines, data-permission-box overflow-y auto/scroll; needs --tables of tables the walk identity cannot read, or hook mode --revoke-app-sp --warehouse 2023d0a3a188bd24) at 1440x900 and 1280x800 via submit_walk.py (--base /Workspace/..., '--' before walk args); record served asset hash vs build; screenshots to reports/c86/shots/REQ-589_<viewport>.png.
WAITING 711630646241419 my-gcp installer run finishes; then submit permission-dialog walk
