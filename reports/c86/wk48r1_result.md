# wk48: REQ-210, REQ-232, REQ-238, REQ-241, REQ-247 (re-walk on an installed dev build)
Branch scratch/c98_wk48 from origin/dev f8b593a78 (f8b593a78). Dry-run release v1.6.2-rc.7-dry built OK on my-gcp (leak scan 0 hits).
Earlier evidence read: REQ-232 and REQ-238 had backend-only PASS lines (c104w02sr2, no viewport walk); REQ-241 and REQ-247 were BLOCKED/no UI walk (c104w29); REQ-210 owed a walk after train A.
Install not done: the installer guard refused (no narrowing of the guard). App inspire-c98-c104w56 on my-gcp has two runs active by its own service principal, started by another session:
 - run 656580745334823 "MVP - AI003UC001 ... v4" (RUNNING 20 min at 20:20Z)
 - run 229147004288878 "AI003UC001 preview validation" (RUNNING)
Installing now would replace the App under a live MVP build. Creating another App is forbidden (100/100), my-adp and my-uae are closed.
Rebuild notes for the next session: build_via_proxy.py writes inspire-assets.tar; extract it into a directory and pass that directory as --assets to rc_release.py (passing the out folder with the tar fails: "databricks-cli-aarch64.zip does not match"). Settings file: ~/rcset_wk48.json (copy of rcset_c104w56 with workspace_folder c98wk48). Build takes about 2 min.
Rows (none walked yet):
REQ-210 BLOCKED not walked, install refused by the busy-run guard (runs above)
REQ-232 BLOCKED not walked, same cause
REQ-238 BLOCKED not walked, same cause
REQ-241 BLOCKED not walked, same cause
REQ-247 BLOCKED not walked, same cause
WAITING 656580745334823 my-gcp when it and run 229147004288878 end (active_only list_runs shows 0 by the App's service principal): rebuild with the notes above, python3 ~/inspire_kit/drive_install.py <repo> v1.6.2-rc.7-dry inspire-c98-c104w56, confirm databricks apps get RUNNING and served hash = built hash, then walk the five rows at 1440x900 and 1280x800
