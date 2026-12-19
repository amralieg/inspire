# wk48: REQ-210, REQ-232, REQ-238, REQ-241, REQ-247 (re-walk on an installed dev build)
Branch scratch/c98_wk48 from origin/dev f8b593a78 (f8b593a78). Dry-run release v1.6.2-rc.7-dry built OK on my-gcp (leak scan 0 hits).
Earlier evidence read: REQ-232 and REQ-238 had backend-only PASS lines (c104w02sr2, no viewport walk); REQ-241 and REQ-247 were BLOCKED/no UI walk (c104w29); REQ-210 owed a walk after train A.
Install not done: the installer guard refused (no narrowing of the guard). App inspire-c98-c104w56 on my-gcp has two runs active by its own service principal, started by another session:
 - run 656580745334823 "MVP - AI003UC001 ... v4" (RUNNING 20 min at 20:20Z)
 - run 229147004288878 "AI003UC001 preview validation" (RUNNING)
Installing now would replace the App under a live MVP build. Creating another App is forbidden (100/100), my-adp and my-uae are closed.
Rebuild notes for the next session: build_via_proxy.py writes inspire-assets.tar; extract it into a directory and pass that directory as --assets to rc_release.py (passing the out folder with the tar fails: "databricks-cli-aarch64.zip does not match"). Settings file: ~/rcset_wk48.json (copy of rcset_c104w56 with workspace_folder c98wk48). Build takes about 2 min.
Rows (none walked yet):
REQ-210 PENDING not walked yet, install in flight
REQ-232 PENDING not walked yet, install in flight
REQ-238 PENDING not walked yet, install in flight
REQ-241 PENDING not walked yet, install in flight
REQ-247 PENDING not walked yet, install in flight
wk48r1 notes: runs 229147004288878 (SUCCESS) and 656580745334823 (INTERNAL_ERROR, another session's MVP build, not this row's) no longer active; install guard passed. Release v1.6.2-rc.7-dry built from branch tip 66e09ec (dev f8b593a78 + febd13410 fixes), 0 leak hits, assets sha256 0508a6da398f, app zip sha256 2ff1e1f978e5. Rebuild needs: venv with databricks-sdk (pip), settings ~/rcset_wk48r1.json (catalog c98_wk8_inst, extra_leak_pattern, assets_cache), rc_release.py args are the repo root twice, tag v1.6.2-rc.7 with --dry-run (work key gets -dry).
WAITING 325615782149367 my-gcp installer job for inspire-c98-c104w56 (workdir ~/c98w/wk48r1, venv, release in work/v1.6.2-rc.7-dry): when it ends SUCCESS run databricks apps get inspire-c98-c104w56 --profile my-gcp (RUNNING), compare served asset hash with the built hash, then walk REQ-210, REQ-232, REQ-238, REQ-241, REQ-247 at 1440x900 and 1280x800
