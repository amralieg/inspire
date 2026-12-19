# hw22 result (branch scratch/c98_hw22, base origin/dev febd13410)

Build state: dry-run release v1.6.2-rc.8-dry built from febd13410 (leak scan 0 hits; wheels via the proxy). Install onto App inspire-c98-yreq092g (my-gcp) refused by the install guard: the App's own service principal has a RUNNING job, run 335288932493028 ("MVP - AI055UC001 ... - v1", started about 16:31Z-ish, 77 min old at 16:48Z). I did not narrow the guard or cancel the run (not mine). No App or job created.

REQ-649 BLOCKED not walked yet: waiting for the install (surface: start wizard, both table-choice paths; test req649SameSteps.ui.test.mjs)
REQ-762 BLOCKED not walked yet: waiting for the install (surface: discovery wizard and Match Use Cases route)
REQ-794 NOT-WALKABLE ledger row is an ETA ask for the whole ledger (coordination), no product surface and no test references it; dev febd13410
REQ-300 BLOCKED not walked yet: waiting for the install (surface: Permission Required dialog; tests permissionCopy, permissionDialogLine, optionalPermission; walk script app/scripts/live_walk/walk300_408.mjs)
REQ-633 BLOCKED not walked yet: waiting for the install (surface: Runs page cards; walk script app/scripts/live_walk/walk633.mjs)

Resume steps for the next session (python with the SDK: ~/c98w/g293/venv/bin/python):
1. databricks jobs get-run 335288932493028 --profile my-gcp  -> proceed only when it is not RUNNING (and no other App SP run).
2. Settings ~/rcset_hw22.json (my-gcp, warehouse 2023d0a3a188bd24, catalog c98_data1410g, scratch_app inspire-c98-yreq092g, leak_scan and net_wait as in the kit README). Rebuild if the work folder is gone: build_via_proxy.py to it/out, untar into it/assets, rc_release.py v1.6.2-rc.8 <repo> <repo> --assets it/assets --dry-run (the tag must be single digits; app_dir and agent_dir are the repo root).
3. INSPIRE_RC_SETTINGS=~/rcset_hw22.json ~/c98w/g293/venv/bin/python ~/inspire_kit/drive_install.py <repo> v1.6.2-rc.8-dry inspire-c98-yreq092g (submit, then WAITING on the installer run, never wait over 5 min).
4. databricks apps get inspire-c98-yreq092g --profile my-gcp (RUNNING), served asset hash = build hash, then walk the rows at 1440x900 and 1280x800.

WAITING 335288932493028 my-gcp when this App-SP MVP run ends, rebuild if needed and run drive_install.py, then walk REQ-649 REQ-762 REQ-300 REQ-633
