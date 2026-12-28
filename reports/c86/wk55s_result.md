wk55s: build v1.6.2-rc.5-dry from dev 47555b1f7 (dry-run release, never published), target App inspire-c98-rc7 on my-gcp (existing App, updated in place; no App created).
Walk scripts on dev: walk442.mjs, walk441a.mjs, valuebar.mjs (REQ-443), walk512b.mjs, walk512f.mjs. Each needs a Discover session id with at least 6 use cases on this App.
Setup notes: rcset file outside git; drive_install needs databricks-sdk (venv in the work folder); rc_release needs --assets as an extracted folder and both dirs as the repo root.
REQ-442 BLOCKED-pending install not finished
REQ-441a BLOCKED-pending install not finished
REQ-443 BLOCKED-pending install not finished
REQ-512b BLOCKED-pending install not finished
REQ-512f BLOCKED-pending install not finished
WAITING 1015030675725741 my-gcp when the installer run is SUCCESS: databricks apps get inspire-c98-rc7 (RUNNING), record served asset hash vs build, find a session with 6+ use cases, submit the five walks via submit_walk.py (--base /Workspace/Users/<you>/walks, -- before walk args) on my-gcp
