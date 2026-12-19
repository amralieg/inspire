REQ-579 build: origin/dev 56d14ea0e as dry-run v1.6.2-rc.9, installed into existing scratch App inspire-c98-wb01 (my-gcp), settings ~/rcset_v579.json, catalog c98_wk8_inst, folder c98v579.
Walker: app/scripts/live_walk/walk579.mjs extended (commit 8667878bf) to also drive the permission dialog: 403 + 14 grants on one App read, statement box must scroll, Copy must put exactly the GRANT lines (with semicolons) on the clipboard. Note: the permission dialog gap is not in the REQ-579 ledger row (Match Monitor boxes); both are walked.
Installer run 83238936323593 submitted on my-gcp at 14:42:54Z.
Next: when the installer run is SUCCESS, submit the walk (submit_walk.py, --base /Workspace/..., my-gcp, walk579.mjs v579 --) at 1440x900 and 1280x800, record REQ-579 PASS|FAIL, then D-33 cleanup (cancel the walk's Match run, delete folder c98v579 and walk folders; the App is reused, not deleted).
WAITING 83238936323593 my-gcp when SUCCESS submit the walk579.mjs walk on App inspire-c98-wb01
