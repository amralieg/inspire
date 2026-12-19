# wkA2 result (REQ-AUD-03 REQ-AUD-04 REQ-AUD-05 REQ-AUD-06 REQ-AUD-07)
Walked dev: 357905845. Profile my-aws. Dry-run release v1.6.2-rc.9 built from 357905845 (leak scan 0 hits), staged in ~/c98w/wkA2/work/v1.6.2-rc.9/release.
Settings: ~/rcset_wkA2.json (catalog amr_ali_cat, warehouse 7c313dcbcd3119c1, scratch App inspire-c98-wka2, workspace folder c98wka2); python venv with databricks-sdk at ~/c98w/wkA2/it/venv (drive_install needs it); extra_leak_pattern is a never-matching placeholder (private pattern not on workers), assets must be the extracted tar folder (out/x).
Prior walks (c104w104, c104w105): none reached a walk; all stopped on "install in progress". REQ-AUD-06 earlier note: a live walk needs three identities, only one available.
Installer run 291180325935411 submitted 06:34:23Z on my-aws, still RUNNING at 06:40Z.
REQ-AUD-03 BLOCKED not walked yet (waiting for install)
REQ-AUD-04 BLOCKED not walked yet (waiting for install)
REQ-AUD-05 BLOCKED not walked yet (waiting for install)
REQ-AUD-06 BLOCKED not walked yet (waiting for install)
REQ-AUD-07 BLOCKED not walked yet (waiting for install)
WAITING 291180325935411 my-aws when the run is TERMINATED SUCCESS: databricks apps get inspire-c98-wka2 --profile my-aws (RUNNING, setup wizard skipped), then submit walkaud07/walkaud05/walkaud03/journey via submit_walk.py --base /Workspace/Users/amr.ali@databricks.com/walks (walkaud03 needs a session id from a discovery run), D-33 cleanup after
