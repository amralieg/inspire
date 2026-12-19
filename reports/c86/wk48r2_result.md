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
wk48r2 notes: run 325615782149367 (installer, my-gcp) FAILED at step_deploy_source: "RuntimeError: Deploy failed: Cannot deploy app inspire-c98-c104w56 as there is a pending deployment in progress for less than 20 minutes" (infrastructure, transient; another session's deployment bundle_20261219_213529 had just gone SUCCEEDED at 21:39Z). Resubmit is the fix, not a code change.
Rebuilt on this Arclet (wk48r1 workdir was gone): release v1.6.2-rc.7-dry from branch tip 803c2baa7 (dev f8b593a78 + febd13410), 0 leak hits; workdir ~/c98w/wk48r2/it (work/v1.6.2-rc.7-dry, venv ~/c98w/q432/venv, settings ~/rcset_wk48r2.json, catalog c98_wk8_inst).
Install at 21:46Z refused by the guard (not narrowed): the App's service principal has two live runs started 21:38Z and 21:46Z by another session: 847455313824244 (MVP build) and 242544153130565 (readiness preview). Only my-gcp holds this App; no new App, no my-adp/my-uae.
Rows (none walked yet):
REQ-210 PENDING install waiting on live App runs
REQ-232 PENDING install waiting on live App runs
REQ-238 PENDING install waiting on live App runs
REQ-241 PENDING install waiting on live App runs
REQ-247 PENDING install waiting on live App runs
WAITING 847455313824244 my-gcp when it and 242544153130565 end (active_only list_runs shows 0 for the App SP): cd ~/c98w/wk48r2/repo; INSPIRE_RC_SETTINGS=~/rcset_wk48r2.json ~/c98w/q432/venv/bin/python ~/inspire_kit/drive_install.py $PWD v1.6.2-rc.7-dry inspire-c98-c104w56 (release already staged; rebuild per notes if the folder is gone), then databricks apps get RUNNING, served hash = built hash, walk the five rows at 1440x900 and 1280x800
