# q150 result (REQ-150)

Step 1: origin/dev c9bb11549 already carries the REQ-150 fix (grant derivation unified under D-1935: d2da0870d, 91546cda3, de2a84660, c8f2292b8, 24c963254; ledger row says "live pending"). No code change needed on this branch.
Step 3: scratch release v1.6.2-rc.9 (dry-run build of dev c9bb11549) uploaded to the workspace; installer run 574129789629829 on my-adp submitted for scratch App inspire-c98-q150 (catalog amrali_semunity, workspace folder c98q150). Settings ~/rcset_q150.json, venv ~/c98w/q150/it/venv.
Live walk (MVP App with its service principal granted on its source table, title carries renamed name, 1440x900 and 1280x800) is still to do once the install is SUCCESS.

REQ-150 PENDING-LIVE c9bb11549 installer run 574129789629829 started 09:41Z, no walk yet

WAITING 574129789629829 my-adp when SUCCESS: open the App inspire-c98-q150, build an MVP over a source table, check the built App SP has the grant and the page shows no "waiting for access" banner at both viewports; then delete the App, job and any schema created (D-33)
